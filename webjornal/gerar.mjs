// Gera o site do Webjornal : node webjornal/gerar.mjs --estado <records.json> --saida <dossier> [--cvm <dossier de zip>]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { byBody, currentMonth, cvmURL, flagPrices, readYear } from './cvm.mjs';
import { groupTrades, secTrades } from './sec.mjs';
import { shortName, slug } from './nomes.mjs';
import { SITE, about, companyPage, home, rankingScript } from './paginas.mjs';

const arg = name => { const i = process.argv.indexOf('--' + name); return i < 0 ? null : process.argv[i + 1]; };

export function build({ years, insiders, previousTrades = [], now }) {
  const filings = years.flatMap(y => y.filings), groups = byBody(flagPrices(years.flatMap(y => y.rows)));
  // Uma companhia é identificada pelo CNPJ: a razão social pode mudar, vale a mais recente.
  const names = new Map();
  for (const g of [...groups].sort((a, b) => a.month.localeCompare(b.month))) names.set(g.cnpj, g.name);
  const used = new Map();
  for (const [cnpj, name] of names) {
    let short = shortName(name);
    if (used.has(slug(short))) short += ' ' + cnpj.slice(0, 2);
    used.set(slug(short), cnpj); names.set(cnpj, { name, short });
  }
  for (const g of groups) Object.assign(g, names.get(g.cnpj));
  const month = currentMonth(filings);
  if (!month) throw new Error('CVM : aucun mois exploitable');
  const inMonth = groups.filter(g => g.month === month);
  if (inMonth.length < 20) throw new Error('CVM : mois anormalement vide, site inchangé');
  const trades = secTrades(insiders, previousTrades);
  const since = new Date(Date.parse(now) - 30 * 86_400_000).toISOString().slice(0, 10);
  const updated = now.slice(0, 10), files = {};
  const delivered = filings.filter(f => f.month === month).map(f => f.delivered).sort().at(-1);
  files['index.html'] = home({ month, groups: inMonth, quiet: [...names.entries()].filter(([cnpj]) => !inMonth.some(g => g.cnpj === cnpj)).map(([, n]) => n), trades: groupTrades(trades.filter(t => t.filed >= since)).slice(0, 20), updated, delivered });
  const companies = new Map();
  for (const g of groups) companies.set(slug(g.short), [...(companies.get(slug(g.short)) || []), g]);
  for (const [id, list] of companies) {
    const latest = [...list].sort((a, b) => b.month.localeCompare(a.month))[0];
    const form = filings.find(f => f.cnpj === latest.cnpj && f.month === latest.month);
    files[`empresa/${id}.html`] = companyPage({ short: latest.short, name: latest.name, cnpj: latest.cnpj, groups: list, form,
      trades: groupTrades(trades.filter(t => t.company === latest.short)) });
  }
  files['sobre.html'] = about(updated);
  files['ranking.js'] = rankingScript;
  files['dados.json'] = JSON.stringify({ licenca: 'ODbL 1.0', fonte: 'CVM, Valores Mobiliários Negociados e Detidos; SEC EDGAR, formulários 4', atualizado: now, mes: month,
    cvm: groups.map(g => ({ cnpj: g.cnpj, companhia: g.name, mes: g.month, grupo: g.body, compras: Math.round(g.bought * 100) / 100, vendas: Math.round(g.sold * 100) / 100, operacoes: g.ops.length })), sec: trades });
  files['robots.txt'] = `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`;
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/sobre', ...[...companies.keys()].sort().map(c => '/empresa/' + c)].map(p => `<url><loc>${SITE}${p}</loc></url>`).join('')}</urlset>`;
  return files;
}

async function main() {
  const now = new Date().toISOString(), out = arg('saida'), year = Number(now.slice(0, 4));
  if (!out || !arg('estado')) throw new Error('usage : --estado <records.json> --saida <dossier>');
  const state = JSON.parse(await readFile(arg('estado'), 'utf8'));
  // Les opérations nominatives déjà publiées sont conservées : l'état d'Actualites.fr ne garde qu'une fenêtre récente.
  const previousTrades = await readFile(join(out, 'dados.json'), 'utf8').then(t => JSON.parse(t).sec, () => []);
  const years = [];
  for (const y of [year - 1, year]) {
    let zip;
    if (arg('cvm')) zip = await readFile(join(arg('cvm'), `vlmo_cia_aberta_${y}.zip`));
    else {
      const response = await fetch(cvmURL(y), { signal: AbortSignal.timeout(120_000) });
      // En janvier, le fichier de l'année nouvelle peut ne pas encore exister.
      if (response.status === 404 && y === year) continue;
      if (!response.ok) throw new Error(`CVM ${y} : HTTP ${response.status}`);
      zip = Buffer.from(await response.arrayBuffer());
    }
    years.push(readYear(zip));
  }
  const files = build({ years, insiders: Object.values(state.insiders || {}), previousTrades, now });
  files['estilo.css'] = await readFile(new URL('./estilo.css', import.meta.url), 'utf8');
  await mkdir(join(out, 'empresa'), { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(join(out, name), text);
  console.log(`${Object.keys(files).length} arquivos gerados`);
}
if (process.argv[1]?.endsWith('gerar.mjs')) await main();
