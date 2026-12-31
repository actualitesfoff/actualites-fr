// Google Actualités : seules les éditions définitives, datées et sourcées de la Lettre du matin.
// Les dates sont celles de l'édition d'origine, jamais celles du build ni de la transaction.
import { newsVisuals } from './news-visual.mjs';
const ORIGIN = 'https://actualites.fr';
const DAY = 86_400_000;
const xml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const parisDay = time => new Intl.DateTimeFormat('sv-SE', { timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit' }).format(time);
function officialDocument(address) {
  try {
    const u = new URL(address);
    return u.protocol === 'https:' && ((u.hostname === 'www.sec.gov' && /^\/Archives\//i.test(u.pathname)) ||
      (u.hostname === 'bdif.amf-france.org' && u.pathname.startsWith('/back/api/v1/documents/')));
  } catch { return false; }
}

export function letterNews(letter) {
  if (!letter || letter.apercu || !/^\d{4}-\d{2}-\d{2}$/.test(letter.date || '') ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(letter.genereeLe || '')) return null;
  const frozen = Date.parse(letter.genereeLe);
  if (!Number.isFinite(frozen) || parisDay(frozen) !== letter.date ||
      new Date(frozen).toISOString().slice(0,19) !== letter.genereeLe.slice(0,19)) return null;
  const items = [letter.france?.cessions, letter.france?.achats, letter.france?.tardives, letter.etatsUnis?.ventes, letter.etatsUnis?.achats]
    .flatMap(a => Array.isArray(a) ? a : []);
  const sourced = items.filter(i => i && (Array.isArray(i.urls) && i.urls.length ? i.urls : [i.url]).some(officialDocument));
  if (!sourced.length) return null;
  const names = [...new Set(sourced.map(i => String(i.issuer?.name || '').trim().replace(/\s+/g,' ')).filter(n => n && n.length <= 70))].slice(0,2);
  const url = ORIGIN + '/lettre/' + letter.date + '/';
  // Date civile de l'édition : le journal stocke l'heure d'arrêté, pas l'heure exacte de première mise en ligne HTML.
  // L'arrêté sert de borne conservatrice pour la fenêtre de 48 heures.
  return { url, visuals:newsVisuals(letter), description:'Édition financière du '+letter.date+' : déclarations réglementaires de dirigeants, documents officiels SEC et AMF.', path:'lettre/'+letter.date+'/index.html', frozen, datePublished:letter.date,
    headline:'Lettre du matin : transactions déclarées des dirigeants'+(names.length ? ' chez '+names.join(' et ') : '') };
}

export function newsSitemap(letters, files, nowIso) {
  const now = Date.parse(nowIso);
  if (!Number.isFinite(now)) throw Error('Google Actualités : horloge de compilation invalide');
  const included = new Map();
  for (const letter of letters) {
    const article = letterNews(letter);
    if (!article || article.frozen > now || now - article.frozen >= 2 * DAY) continue;
    const html = files[article.path];
    if (!html || /<meta name="robots" content="noindex/i.test(html) ||
        !html.includes('rel="canonical" href="'+article.url+'"') ||
        !html.includes('"@type":"NewsArticle"')) continue;
    included.set(article.url, article);
  }
  const entries = [...included.values()].sort((a,b) => b.frozen-a.frozen).slice(0,1000);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
    entries.map(a => '<url><loc>'+xml(a.url)+'</loc><news:news><news:publication><news:name>Actualites.fr</news:name><news:language>fr</news:language></news:publication><news:publication_date>'+xml(a.datePublished)+'</news:publication_date><news:title>'+xml(a.headline)+'</news:title></news:news></url>').join('\n') +
    '\n</urlset>\n';
}

export function letterNewsSchema(article) {
  return JSON.stringify({'@context':'https://schema.org','@type':'NewsArticle','@id':article.url+'#article',
    mainEntityOfPage:{'@id':article.url+'#webpage'},headline:article.headline,datePublished:article.datePublished,
    description:article.description,articleSection:'Actualités financières',...(article.visuals.length ? {image:article.visuals.map(v=>ORIGIN+'/'+v.path)} : {}),
    inLanguage:'fr',author:{'@type':'Organization',name:'Actualites.fr',url:ORIGIN+'/a-propos/'},
    publisher:{'@type':'Organization',name:'Actualites.fr',url:ORIGIN+'/'} }).replace(/</g,'\\u003c');
}

export function newsArchive(letters,files,nowIso) {
 const now=Date.parse(nowIso);
 const records=new Map();
 for(const letter of letters){
   const a=letterNews(letter);
   if(a && a.frozen<=now && files[a.path] && !/<meta name="robots" content="noindex/i.test(files[a.path])) records.set(a.url,a);
 }
 return [...records.values()].sort((a,b)=>b.frozen-a.frozen);
}
export function newsFeed(articles, nowIso) {
 const updated=articles.length?new Date(articles[0].frozen).toISOString():new Date(nowIso).toISOString();
 return '<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="fr"><id>'+ORIGIN+'/actualites.xml</id><title>Actualites.fr : actualités financières</title><link rel="self" href="'+ORIGIN+'/actualites.xml"/><link href="'+ORIGIN+'/actualites/"/><updated>'+updated+'</updated><author><name>Actualites.fr</name></author>'+articles.slice(0,30).map(a=>'<entry><id>'+xml(a.url)+'</id><title>'+xml(a.headline)+'</title><link href="'+xml(a.url)+'"/><updated>'+new Date(a.frozen).toISOString()+'</updated><summary>'+xml(a.description)+'</summary></entry>').join('')+'</feed>\n';
}
