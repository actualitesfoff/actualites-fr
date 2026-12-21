import { parseXML, kids, txt } from './xml.mjs';
import { ALLOWED_HOSTS } from './net.mjs';

const origin = 'https://actualites.fr';
const index = origin + '/sitemap.xml';
const children = ['sitemap-site.xml','sitemap-milliardaires.xml','sitemap-navigation.xml'].map(x => origin+'/'+x);
const endpoint = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent('sc-domain:actualites.fr') + '/sitemaps';
const pages = ['/', '/societes/', '/dirigeants/', '/analyses/', '/declarations-sec/', '/elus/'];
const requireOk = (condition, message) => { if (!condition) throw Error(message); };

async function request(fetcher, url, init = {}) {
  const target = new URL(url);
  requireOk(target.protocol === 'https:' && ALLOWED_HOSTS.has(target.hostname), 'Destination non autorisée');
  const response = await fetcher(url, { headers:{'user-agent':'Actualites.fr/1.0 (+https://actualites.fr/contact/; GitHub Actions SEO)',accept:target.pathname.endsWith('.xml')?'application/xml,text/xml;q=0.9,*/*;q=0.1':'text/html,text/plain;q=0.9,*/*;q=0.1'}, ...init, redirect:'error', signal:AbortSignal.timeout(15000) });
  if (!response.ok) {
    const ray = response.headers.get('cf-ray') || '';
    const challenge = response.headers.get('cf-mitigated') === 'challenge';
    throw Error('HTTP '+response.status+' sur '+target.pathname+(challenge?' (défi Cloudflare)':'')+(/^[a-f0-9]+-[A-Z]+$/.test(ray)?' Ray '+ray:''));
  }
  return response;
}
async function publicText(fetcher,url) {
  const response = await request(fetcher,url);
  const bytes = [];
  let size = 0;
  for await (const part of response.body) {
    size += part.length;
    requireOk(size <= 10_000_000, 'Réponse trop volumineuse');
    bytes.push(part);
  }
  return Buffer.concat(bytes).toString('utf8');
}
export function locations(xml, isIndex=false) {
  const root = parseXML(xml,{maxLength:10000000,maxNodes:200000});
  const kind = isIndex ? 'sitemap' : 'url';
  requireOk(root.name === (isIndex ? 'sitemapindex' : 'urlset'), 'Racine XML inattendue');
  const entries = kids(root,kind);
  requireOk(entries.length > 0 && entries.length <= 50000 && entries.length === root.children.length,'Nombre ou type d’entrées invalide');
  const urls = new Set();
  for (const entry of entries) {
    const loc = kids(entry,'loc');
    requireOk(loc.length === 1 && !loc[0].children.length && loc[0].text.length <= 2048,'Élément loc invalide');
    const value = txt(loc[0],2048);
    const url = new URL(value);
    requireOk(url.origin === origin && !url.username && !url.password && !url.hash && value.startsWith(origin+'/'),'URL hors domaine canonique');
    requireOk(!urls.has(url.href),'URL en double');
    urls.add(url.href);
  }
  return urls;
}

export async function auditPublic(fetcher=fetch) {
  const robots = await publicText(fetcher,origin+'/robots.txt');
  const lines = robots.split(/\r?\n/).map(x=>x.split('#')[0].trim()).filter(Boolean);
  requireOk(lines.some(x=>/^user-agent:\s*\*$/i.test(x)) && !lines.some(x=>/^disallow:\s*\/$/i.test(x)), 'Vérifier robots.txt (blocage racine ou groupe absent)');
  for (const url of [index,children[0]]) requireOk(lines.some(x=>x.replace(/^sitemap:\s*/i,'')===url),'Sitemap absent de robots.txt : '+url);
  const listed = locations(await publicText(fetcher,index),true);
  requireOk(children.every(url=>listed.has(url)) && listed.size===children.length,'Composition inattendue de l’index');
  const result = [];
  for (const url of children) {
    const entries = locations(await publicText(fetcher,url));
    if (url === children[0]) for (const path of pages) requireOk(entries.has(origin+path),'URL absente du plan : '+path);
    result.push(url+' — '+entries.size+' URL');
  }
  for (const path of pages) {
    const url = origin+path;
    const r = await request(fetcher,url);
    const html = await r.text();
    const tags = html.match(/<(?:meta|link)\b[^>]*>/gi) || [];
    const canon = tags.filter(t=>/\brel=["']canonical["']/i.test(t));
    requireOk(canon.length===1 && canon[0].match(/\bhref=["']([^"']+)["']/i)?.[1]===url,'Canonique incorrecte : '+path);
    requireOk(!/\b(noindex|none)\b/i.test(r.headers.get('x-robots-tag')||'') &&
      !tags.some(t=>/\bname=["'](?:robots|googlebot)["']/i.test(t) && /\b(noindex|none)\b/i.test(t)), 'Indexation interdite : '+path);
  }
  return [...result,pages.length+' pages contrôlées. Lecture par Google non vérifiée par ce test public.'];
}

// Le jeton ne sort jamais de l'API Google. Aucune destination fournie par le XML ou par l'utilisateur.
export async function checkGoogle({token,submit=false,fetcher=fetch}) {
  requireOk(typeof token==='string' && token.trim().length>0,'Jeton Google absent');
  const headers = {authorization:'Bearer '+token};
  const get = async suffix => {
    const data = await (await request(fetcher,endpoint+suffix,{headers})).json();
    requireOk(data && typeof data==='object' && !Array.isArray(data) && !data.error &&
      (Array.isArray(data.sitemap) || Object.keys(data).length===0),'Réponse Search Console invalide');
    return data.sitemap || [];
  };
  const maps = await get('');
  const current = maps.find(m=>m.path===index);
  if (!current) {
    if (!submit) return {problems:1,lines:['Index absent des sitemaps soumis à Google.']};
    await auditPublic(fetcher);
    await request(fetcher,endpoint+'/'+encodeURIComponent(index),{headers,method:'PUT'});
    return {problems:0,lines:['Soumission acceptée par Google. Traitement et indexation à confirmer.']};
  }
  const lines = [];
  let problems = 0;
  const report = (url,record) => {
    if (!record) { problems++; lines.push(url+' — absent du rapport Google'); return; }
    const errors = Number(record.errors ?? 0), warnings = Number(record.warnings ?? 0);
    const stamp = Date.parse(record.lastDownloaded);
    const read = Number.isFinite(stamp) ? new Date(stamp).toISOString() : 'non vérifiée';
    if (errors || warnings || !Number.isFinite(errors+warnings) || record.isPending || !Number.isFinite(stamp)) problems++;
    lines.push(url+' — dernière lecture '+read+', erreurs '+errors+', avertissements '+warnings+(record.isPending?' (en attente)':''));
  };
  report(index,current);
  if (current.isPending) return {problems,lines};
  const nested = await get('?sitemapIndex='+encodeURIComponent(index));
  for (const url of children) report(url,nested.find(x=>x.path===url));
  return {problems,lines};
}
