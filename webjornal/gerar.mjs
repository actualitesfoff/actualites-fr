// Gera o site do Webjornal : node webjornal/gerar.mjs --estado <records.json> --saida <dossier> [--cvm <dossier de fichiers>]
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { byBody, currentMonth, cvmURL, flagPrices, readYear } from './cvm.mjs';
import { CAD_URL, fcaURL, readSectors, readTickers } from './cadastro.mjs';
import { groupTrades, secTrades } from './sec.mjs';
import { shortName, slug } from './nomes.mjs';
import { GUIDES } from './guias.mjs';
import { assets } from './base.mjs';
import { BODIES, SITE, about, bodyPage, companyPage, guidePage, home, indexes, monthPage, personPage, sectorPage, yearPage } from './paginas.mjs';

const FIRST_YEAR = 2018;
const arg = name => { const i = process.argv.indexOf('--' + name); return i < 0 ? null : process.argv[i + 1]; };
const push = (map, key, value) => { if (!map.has(key)) map.set(key, []); map.get(key).push(value); };

// Une société est identifiée par son CNPJ : la raison sociale peut changer, la plus récente vaut. Quand deux
// sociétés auraient le même nom court, la plus récemment active le garde et l'autre prend son nom complet.
export function identify(groups, sectors, tickers) {
  const byId = new Map(), used = new Set(), out = [];
  for (const g of groups) push(byId, g.cnpj, g);
  const all = [...byId].map(([cnpj, list]) => ({ cnpj, list: list.sort((a, b) => a.month.localeCompare(b.month)) }))
    .sort((a, b) => b.list.at(-1).month.localeCompare(a.list.at(-1).month) || b.list.length - a.list.length || a.cnpj.localeCompare(b.cnpj));
  for (const { cnpj, list } of all) {
    const name = list.at(-1).name.replace(/\s+/g, ' ').trim();
    let short = shortName(name);
    if (used.has(slug(short))) short = shortName(name, true);
    if (used.has(slug(short))) short += ' ' + cnpj.slice(0, 2);
    const id = slug(short), s = sectors.get(cnpj), sector = s ? { ...s, id: slug(s.name) } : null;
    used.add(id);
    for (const g of list) Object.assign(g, { id, short, sector });
    out.push({ id, short, name, cnpj, sector, tickers: tickers.get(cnpj) || [], groups: list });
  }
  return out;
}

export function build({ years, insiders, previousTrades = [], sectors = new Map(), tickers = new Map(), now }) {
  const filings = years.flatMap(y => y.filings), groups = byBody(flagPrices(years.flatMap(y => y.rows)));
  const companies = identify(groups, sectors, tickers), known = new Set(companies.map(c => c.id));
  const month = currentMonth(filings);
  if (!month) throw new Error('CVM : aucun mois exploitable');
  const months = new Map();
  for (const g of groups) push(months, g.month, g);
  if ((months.get(month) || []).length < 20) throw new Error('CVM : mois anormalement vide, site inchangé');
  const files = {}, updated = now.slice(0, 10), pages = [];
  // `lastmod` : date de la donnée la plus récente de la page, pas celle de la génération.
  const add = (path, html, lastmod) => { files[path.slice(1) + '.html'] = html; if (!html.includes('name="robots" content="noindex')) pages.push([path, lastmod]); };
  const formOf = new Map(filings.map(f => [f.cnpj + f.month, f])), deliveredIn = new Map();
  for (const f of filings) if (f.delivered > (deliveredIn.get(f.month) || '')) deliveredIn.set(f.month, f.delivered);

  const trades = secTrades(insiders, previousTrades), people = new Map(), ids = new Set();
  for (const t of trades) push(people, t.ownerId, t);
  const persons = [...people.values()].map(list => {
    let id = slug(list[0].owner); if (ids.has(id)) id += '-' + list[0].ownerId; ids.add(id);
    const url = '/pessoa/' + id; for (const t of list) t.personURL = url;
    return { url, name: list[0].owner, trades: list, grouped: groupTrades(list) };
  });
  const since = new Date(Date.parse(now) - 30 * 86_400_000).toISOString().slice(0, 10);
  const sectorList = [...new Map(companies.filter(c => c.sector).map(c => [c.sector.id, c.sector])).values()].sort((a, b) => a.name.localeCompare(b.name, 'pt'))
    .map(s => ({ ...s, companies: companies.filter(c => c.sector?.id === s.id).sort((a, b) => a.short.localeCompare(b.short, 'pt')) })).map(s => ({ ...s, count: s.companies.length }));
  // Un mois plus récent que le mois affiché est encore en cours de dépôt : sa page existe mais n'est pas indexée.
  const monthList = [...months.keys()].sort().reverse(), done = monthList.filter(m => m <= month), yearList = [...new Set(done.map(m => m.slice(0, 4)))];

  files['index.html'] = home({ month, groups: months.get(month), trades: groupTrades(trades.filter(t => t.filed >= since)).slice(0, 8), updated, delivered: deliveredIn.get(month), companies, sectors: sectorList, months: done, years: yearList });
  pages.push(['/', updated]);
  for (const c of companies) {
    const last = c.groups.at(-1).month, own = groupTrades(trades.filter(t => slug(t.company) === c.id));
    const peers = c.sector ? sectorList.find(s => s.id === c.sector.id).companies.filter(p => p !== c && p.groups.at(-1).month >= `${Number(month.slice(0, 4)) - 1}`).sort((a, b) => b.groups.length - a.groups.length).slice(0, 8) : [];
    const form = formOf.get(c.cnpj + last);
    add('/empresa/' + c.id, companyPage({ company: c, form, trades: own, month, peers }), [form?.delivered, own[0]?.filed].filter(Boolean).sort().at(-1));
  }
  for (const s of sectorList) add('/setor/' + s.id, sectorPage({ sector: s, companies: s.companies, month }), deliveredIn.get(month));
  monthList.forEach((m, i) => add('/mes/' + m, monthPage({ month: m, groups: months.get(m), previous: monthList[i + 1], next: monthList[i - 1], partial: m > month }), deliveredIn.get(m)));
  for (const y of yearList) { const list = groups.filter(g => g.month.startsWith(y) && g.month <= month); add('/ano/' + y, yearPage({ year: y, groups: list, all: yearList, month }), deliveredIn.get(list.map(g => g.month).sort().at(-1))); }
  const bodies = Object.keys(BODIES).filter(b => groups.some(g => g.body === b));
  for (const b of bodies) { const list = groups.filter(g => g.body === b); add('/grupo/' + BODIES[b][0], bodyPage({ body: b, groups: list, month }), deliveredIn.get(month)); }
  for (const p of persons) add(p.url, personPage({ person: p, known }), p.trades[0].filed);
  for (const g of GUIDES) add('/guia/' + g.id, guidePage(g));
  for (const [name, html] of Object.entries(indexes({ companies, sectors: sectorList, months: done, years: yearList, people: persons, bodies }))) add('/' + name.replace('.html', ''), html);
  add('/sobre', about(updated));

  files['dados.json'] = JSON.stringify({ licenca: 'ODbL 1.0', fonte: 'CVM, Valores Mobiliários Negociados e Detidos; SEC EDGAR, formulários 4', atualizado: now, mes: month,
    colunas: ['cnpj', 'companhia', 'mes', 'grupo', 'compras', 'vendas', 'operacoes'],
    cvm: groups.map(g => [g.cnpj, g.short, g.month, g.body, Math.round(g.bought * 100) / 100, Math.round(g.sold * 100) / 100, g.ops.length]), sec: trades.map(({ personURL, ...t }) => t) });
  files['robots.txt'] = `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`;
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(([p, d]) => `<url><loc>${SITE}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('')}</urlset>`;
  return files;
}

async function main() {
  const now = new Date().toISOString(), out = arg('saida'), year = Number(now.slice(0, 4)), local = arg('cvm');
  if (!out || !arg('estado')) throw new Error('usage : --estado <records.json> --saida <dossier>');
  const state = JSON.parse(await readFile(arg('estado'), 'utf8'));
  // Les opérations nominatives déjà publiées sont conservées : l'état d'Actualites.fr ne garde qu'une fenêtre récente.
  const previousTrades = await readFile(join(out, 'dados.json'), 'utf8').then(t => JSON.parse(t).sec, () => []);
  // En janvier, le fichier de l'année nouvelle peut ne pas encore exister : `optional` accepte alors une absence.
  const load = async (url, optional) => {
    if (local) return readFile(join(local, url.split('/').pop())).catch(e => { if (optional) return null; throw e; });
    const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
    if (response.status === 404 && optional) return null;
    if (!response.ok) throw new Error(`${url} : HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  };
  const zips = await Promise.all(Array.from({ length: year - FIRST_YEAR + 1 }, (_, i) => load(cvmURL(FIRST_YEAR + i), FIRST_YEAR + i === year)));
  const sectors = readSectors(await load(CAD_URL)), tickers = readTickers(await load(fcaURL(year), true) || await load(fcaURL(year - 1)));
  const here = name => readFile(new URL(name, import.meta.url), 'utf8');
  const [css, js] = await Promise.all([here('./estilo.css'), here('./webjornal.js')]);
  const style = css + Array.from({ length: 100 }, (_, i) => `.w${i + 1}{width:${i + 1}%}`).join('');
  assets.v = createHash('sha256').update(style + js).digest('hex').slice(0, 8);
  const files = { ...build({ years: zips.filter(Boolean).map(readYear), insiders: Object.values(state.insiders || {}), previousTrades, sectors, tickers, now }), 'estilo.css': style, 'webjornal.js': js };
  for (const dir of new Set(Object.keys(files).map(dirname))) await mkdir(join(out, dir), { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(join(out, name), text);
  await cp(new URL('./midia', import.meta.url), join(out, 'midia'), { recursive: true });
  console.log(`${Object.keys(files).length} arquivos gerados, ${files['sitemap.xml'].split('<url>').length - 1} páginas no sitemap`);
}
if (process.argv[1]?.endsWith('gerar.mjs')) await main();
