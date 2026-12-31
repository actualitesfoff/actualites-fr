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
import { readAccounts, readNews, readReference, url as docURL } from './fundamentos.mjs';
import { glossary, has, holdersPage, newsPage, payPage, rankingIndex, rankingPage, rankings, resultsPage } from './dossie.mjs';
import { LEGAL, contactPage, legalPage, siteMap } from './legal.mjs';
import { esc } from './formatos.mjs';
import { researchPages } from './imprensa.mjs';
import { BODIES, SITE, bodyPage, companyPage, concentrationPage, guidePage, home, indexes, monthPage, personPage, photo, sectorPage, yearPage } from './paginas.mjs';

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
    out.push({ id, short, name, cnpj, sector, tickers: tickers.get(cnpj) || [], groups: list, accounts: [], quarters: [], ref: null, news: [], stock: null, other: [] });
  }
  return out;
}

// Rattache à chaque société ses comptes, ses actionnaires, ses communiqués et les positions de ses organes.
export function enrich(companies, years, month, { accounts = new Map(), quarters = new Map(), reference = new Map(), news = new Map() }) {
  const byId = new Map(companies.map(c => [c.cnpj, c])), stocks = new Map();
  for (const y of years) {
    for (const [key, quantity] of y.stock) { const [cnpj, m, body] = key.split('|'); if (m > month) continue; if (!stocks.has(cnpj)) stocks.set(cnpj, new Map()); const s = stocks.get(cnpj); if (!s.has(m)) s.set(m, new Map()); s.get(m).set(body, quantity); }
    for (const [key, o] of y.other) { const [cnpj, m, body, kind] = key.split('|'); byId.get(cnpj)?.other.push({ month: m, body, kind, ...o }); }
  }
  const sorted = map => [...(map?.values() || [])].sort((a, b) => a.end.localeCompare(b.end));
  for (const c of companies) {
    c.accounts = sorted(accounts.get(c.cnpj)).filter(a => a.revenue !== undefined || a.profit !== undefined); c.quarters = sorted(quarters.get(c.cnpj)).filter(q => q.profit !== undefined).slice(-6);
    c.ref = reference.get(c.cnpj) || null; c.news = news.get(c.cnpj) || [];
    const s = stocks.get(c.cnpj), last = s && [...s.keys()].sort().at(-1), before = last && `${Number(last.slice(0, 4)) - 1}${last.slice(4)}`;
    // Certains formulaires comptent plusieurs fois les mêmes titres : une position supérieure au capital n'est pas affichée,
    // ni la comparaison sur un an après une division ou un regroupement d'actions.
    const fits = m => { const t = [...(s?.get(m)?.values() || [])].reduce((a, b) => a + b, 0); return t > 0 && t <= (c.ref?.shares?.total || 0) * 1.001; };
    const split = c.other.some(o => o.month >= before && /Desdobramento|Grupamento|Bonifica/i.test(o.kind));
    if (last && fits(last)) c.stock = { month: last, now: s.get(last), before, old: !split && fits(before) ? s.get(before) : undefined };
  }
}

export function build({ years, insiders, previousTrades = [], sectors = new Map(), tickers = new Map(), documents = {}, now }) {
  const filings = years.flatMap(y => y.filings), groups = byBody(flagPrices(years.flatMap(y => y.rows)));
  const companies = identify(groups, sectors, tickers), known = new Set(companies.map(c => c.id));
  const month = currentMonth(filings);
  if (!month) throw new Error('CVM : aucun mois exploitable');
  enrich(companies, years, month, documents);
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

  const ranks = rankings(companies, month), facts = companies.flatMap(c => c.news.filter(n => n.kind === 'Fato Relevante').map(n => ({ ...n, company: has.comunicados(c) ? c : null, short: c.short }))).filter(n => n.company).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 80);
  files['index.html'] = home({ news: facts, rankings: ranks, month, groups: months.get(month), trades: groupTrades(trades.filter(t => t.filed >= since)).slice(0, 8), updated, delivered: deliveredIn.get(month), companies, sectors: sectorList, months: done, years: yearList });
  pages.push(['/', updated]);
  for (const c of companies) {
    const last = c.groups.at(-1).month, own = groupTrades(trades.filter(t => slug(t.company) === c.id));
    const peers = c.sector ? sectorList.find(s => s.id === c.sector.id).companies.filter(p => p !== c && p.groups.at(-1).month >= `${Number(month.slice(0, 4)) - 1}`).sort((a, b) => b.groups.length - a.groups.length).slice(0, 8) : [];
    const form = formOf.get(c.cnpj + last);
    add('/empresa/' + c.id, companyPage({ company: c, form, trades: own, month, peers }), [form?.delivered, own[0]?.filed, c.news[0]?.date].filter(Boolean).sort().at(-1));
    const cover = photo(c.sector), near = kind => peers.filter(has[kind]);
    if (has.resultados(c)) add('/resultados/' + c.id, resultsPage(c, near('resultados'), cover), [c.accounts.at(-1).refer, c.quarters.at(-1)?.refer].filter(Boolean).sort().at(-1));
    if (has.acionistas(c)) add('/acionistas/' + c.id, holdersPage(c, near('acionistas'), cover), c.ref.base.date);
    if (has.remuneracao(c)) add('/remuneracao/' + c.id, payPage(c, (sectorList.find(s => s.id === c.sector?.id)?.companies || []).filter(p => p !== c && has.remuneracao(p)), cover));
    if (has.comunicados(c)) add('/comunicados/' + c.id, newsPage(c, cover), c.news[0].date);
  }
  for (const s of sectorList) add('/setor/' + s.id, sectorPage({ sector: s, companies: s.companies, month }), deliveredIn.get(month));
  monthList.forEach((m, i) => add('/mes/' + m, monthPage({ month: m, groups: months.get(m), previous: monthList[i + 1], next: monthList[i - 1], partial: m > month, before: months.get(monthList[i + 1]), lastYear: months.get(`${Number(m.slice(0, 4)) - 1}${m.slice(4)}`) }), deliveredIn.get(m)));
  for (const y of yearList) { const list = groups.filter(g => g.month.startsWith(y) && g.month <= month); add('/ano/' + y, yearPage({ year: y, groups: list, all: yearList, month }), deliveredIn.get(list.map(g => g.month).sort().at(-1))); }
  const bodies = Object.keys(BODIES).filter(b => groups.some(g => g.body === b));
  for (const b of bodies) { const list = groups.filter(g => g.body === b); add('/grupo/' + BODIES[b][0], bodyPage({ body: b, groups: list, month }), deliveredIn.get(month)); }
  for (const p of persons) add(p.url, personPage({ person: p, known }), p.trades[0].filed);
  for (const g of GUIDES) add('/guia/' + g.id, guidePage(g), g.edition);
  for (const [name, html] of Object.entries(indexes({ companies, sectors: sectorList, months: done, years: yearList, people: persons, bodies, news: facts }))) add('/' + name.replace('.html', ''), html);
  for (const r of ranks) add('/ranking/' + r.id, rankingPage(r, ranks, companies.length, month));
  if (ranks.length) add('/rankings', rankingIndex(ranks));
  else files['rankings.html'] = rankingIndex(ranks);
  add('/estudos/concentracao', concentrationPage({ groups, month, delivered: deliveredIn.get(month) }), deliveredIn.get(month));
  for (const [path, html] of Object.entries(researchPages({ groups, month, delivered: deliveredIn.get(month) }))) add(path, html);
  add('/glossario', glossary());
  for (const p of LEGAL) add('/' + p.id, legalPage(p));
  add('/contato', contactPage()); add('/mapa-do-site', siteMap({ sectors: sectorList, years: yearList, guides: GUIDES, rankings: ranks }));

  files['dados.json'] = JSON.stringify({ licenca: 'ODbL 1.0', fonte: 'CVM, Valores Mobiliários Negociados e Detidos; SEC EDGAR, formulários 4', atualizado: now, mes: month,
    colunas: ['cnpj', 'companhia', 'mes', 'grupo', 'compras', 'vendas', 'operacoes'],
    cvm: groups.map(g => [g.cnpj, g.short, g.month, g.body, Math.round(g.bought * 100) / 100, Math.round(g.sold * 100) / 100, g.ops.length]), sec: trades.map(({ personURL, ...t }) => t) });
  files['robots.txt'] = `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`;
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(([p, d]) => `<url><loc>${SITE}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('')}</urlset>`;
  const latest = [...done.slice(0, 6).map(m => ({ url: '/mes/' + m, title: files[`mes/${m}.html`].match(/<title>(.*?) \| Webjornal/)[1], date: deliveredIn.get(m) })), ...persons.map(p => ({ url: p.url, title: esc(`${p.name}: declaração de compra ou venda de ações`), date: p.trades[0].filed })), ...GUIDES.map(g => ({ url: '/guia/' + g.id, title: esc(g.title), date: g.edition, published: g.published }))].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  files['feed.xml'] = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Webjornal</title><link>${SITE}/</link><description>Quem compra e quem vende ações por dentro das empresas brasileiras.</description><language>pt-br</language>${latest.map(x => `<item><title>${x.title}</title><link>${SITE}${x.url}</link><guid>${SITE}${x.url}</guid>${x.published ? `<pubDate>${new Date(x.published).toUTCString()}</pubDate>` : ''}</item>`).join('')}</channel></rss>`;
  files['llms.txt'] = `# Webjornal\n\n> Compras e vendas de ações por insiders de ${companies.length} companhias brasileiras, com resultados, acionistas, remuneração e comunicados, a partir de dados oficiais da CVM e da SEC. Último mês completo: ${month}.\n\n${[['/empresas', 'Empresas de A a Z'], ['/setores', 'Setores'], ['/meses', 'Arquivo mensal'], ['/rankings', 'Rankings'], ['/estudos', 'Estudos comparativos'], ['/imprensa', 'Sala de imprensa'], ['/imprensa/explorador', 'Explorador de dados CVM'], ['/imprensa/pautas', 'Pautas para jornalistas'], ['/estudos/concentracao', 'Estudo de concentração das compras e vendas'], ['/fatos-relevantes', 'Fatos relevantes'], ['/pessoas', 'Declarações com nome'], ['/guias', 'Guias'], ['/glossario', 'Glossário'], ['/metodologia', 'Metodologia'], ['/fontes-e-licencas', 'Fontes e licenças (ODbL)'], ['/dados.json', 'Base derivada em JSON']].map(([u, n]) => `- [${n}](${SITE}${u})`).join('\n')}\n\nCite o Webjornal e a CVM. Informação, não recomendação de investimento.\n`;
  files['security.txt'] = `Contact: ${SITE}/contato?assunto=seguranca\nExpires: ${new Date(Date.parse(now) + 180 * 86_400_000).toISOString()}\nPreferred-Languages: pt, en, fr\nCanonical: ${SITE}/.well-known/security.txt\nPolicy: ${SITE}/seguranca\n`;
  // Empreinte de chaque page indexable : le workflow ne signale aux moteurs que les pages nouvelles ou modifiées.
  files['paginas.json'] = JSON.stringify(Object.fromEntries(pages.map(([p]) => [p, createHash('sha256').update((files[p === '/' ? 'index.html' : p.slice(1) + '.html']).replace(/\?v=[^"]*/g, '')).digest('hex').slice(0, 12)])));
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
  // Un exercice est publié au printemps suivant : l'année précédente peut manquer. Chaque fichier annuel contient deux exercices.
  const documents = { accounts: new Map(), quarters: new Map(), reference: new Map(), news: new Map() };
  for (const y of [year - 1, year - 2, year - 4, year - 6]) { const f = await load(docURL('DFP', y), y === year - 1); if (f) readAccounts(f, false, documents.accounts); }
  for (const y of [year - 1, year]) {
    const [itr, fre, ipe] = await Promise.all(['ITR', 'FRE', 'IPE'].map(k => load(docURL(k, y), true)));
    if (itr) readAccounts(itr, true, documents.quarters);
    if (fre) for (const [cnpj, r] of readReference(fre)) documents.reference.set(cnpj, r);
    if (ipe) readNews(ipe, documents.news);
  }
  if (documents.accounts.size < 200 || documents.reference.size < 200 || documents.news.size < 200) throw new Error('CVM : documents incomplets, site inchangé');
  const here = name => readFile(new URL(name, import.meta.url), 'utf8');
  const [css, js] = await Promise.all([here('./estilo.css'), here('./webjornal.js')]);
  const style = css + Array.from({ length: 100 }, (_, i) => `.w${i + 1}{width:${i + 1}%}`).join('');
  assets.v = createHash('sha256').update(style + js).digest('hex').slice(0, 8);
  const files = { ...build({ years: zips.filter(Boolean).map(readYear), insiders: Object.values(state.insiders || {}), previousTrades, sectors, tickers, documents, now }), 'estilo.css': style, 'webjornal.js': js };
  for (const dir of new Set(Object.keys(files).map(dirname))) await mkdir(join(out, dir), { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(join(out, name), text);
  await cp(new URL('./midia', import.meta.url), join(out, 'midia'), { recursive: true });
  console.log(`${Object.keys(files).length} arquivos gerados, ${files['sitemap.xml'].split('<url>').length - 1} páginas no sitemap`);
}
if (process.argv[1]?.endsWith('gerar.mjs')) await main();


