import { esc, isRelative } from './render.mjs';
import { currencyOf, officialURL, sourceName } from './pages.mjs';

const validDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d;
const indexable = html => typeof html === 'string' && !/<meta name="robots" content="noindex/i.test(html);
const path = (kind,x) => `${kind}/${x.slug}/index.html`;
const link = (kind,x) => `<a href="/${kind}/${encodeURIComponent(x.slug)}/">${esc(x.name)}</a>`;
const doc = r => `<a href="${esc(r.url)}">${sourceName(r)}</a>`;
const order = (a,b) => b.date.localeCompare(a.date) || String(a.id).localeCompare(String(b.id));

// Seules les lignes sourcées et datées entrent dans les comptes. Aucun mois vide extrapolé.
export function historyRows(rows, nowIso) {
  const end = nowIso.slice(0,10), seen = new Set();
  return rows.filter(r => {
    if (!['amf','sec'].includes(r.source) || !r.id || !officialURL(r.url) || !validDate(r.date) || r.date > end || r.flags?.includes('date_posterieure')) return false;
    const expected = r.source === 'sec' ? 'www.sec.gov' : 'bdif.amf-france.org';
    if (new URL(r.url).hostname !== expected) return false;
    const k = r.source+':'+r.id;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  }).sort(order);
}

export function monthlyHistory(rows) {
  const map = new Map();
  for (const r of rows) {
    const month = r.date.slice(0,7), k = month+':'+r.source;
    if (!map.has(k)) map.set(k,{month,source:r.source,achat:0,vente:0,autre:0,documents:new Set(),lines:[]});
    const b = map.get(k);
    b[r.direction === 'achat' || r.direction === 'vente' ? r.direction : 'autre']++;
    b.documents.add(r.url);
    b.lines.push(r);
  }
  return [...map.values()].sort((a,b)=>b.month.localeCompare(a.month)||a.source.localeCompare(b.source));
}

// Les lignes sont déjà dédoublonnées par historyRows. Aucun solde entre devises.
const amountFormat = new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
export function monthlyAmounts(lines, side) {
  const sums = new Map();
  let excluded = 0;
  for (const r of lines) {
    if (r.direction !== side) continue;
    const currency = currencyOf(r);
    const cents = Math.round(r.value * 100);
    if (r.table !== 'action' || !currency || !Number.isFinite(r.value) || r.value <= 0 ||
        !Number.isSafeInteger(cents) || cents <= 0 || r.flags?.includes('vente_impot') ||
        (r.source === 'sec' && r.currency && r.currency !== 'USD')) {
      excluded++;
      continue;
    }
    sums.set(currency,(sums.get(currency) || 0n) + BigInt(cents));
  }
  const text = [...sums].sort(([a],[b])=>a.localeCompare(b)).map(([currency,cents])=>
    amountFormat.format((cents / 100n).toString()+'.'+String(cents % 100n).padStart(2,'0'))+' '+currency);
  if (excluded) text.push(excluded+' hors total');
  return text.join(' · ');
}

function sideCell(b, side, label) {
  const detail = monthlyAmounts(b.lines,side);
  return `<td data-l="${label}">${b[side]}${detail ? '<br><span class="small">'+esc(detail)+'</span>' : ''}</td>`;
}

function references(b, kind, dir, files) {
  const docs = new Map(), entities = new Map();
  const target = kind === 'societe' ? 'dirigeant' : 'societe';
  for (const r of b.lines) {
    if (!docs.has(r.url)) docs.set(r.url,r);
    const owner = r.owners?.[0];
    const x = target === 'societe' ? dir.companies.get(dir.keyOf(r))
      : owner && !isRelative(owner) && dir.people.get(dir.personOf(r,owner));
    if (x && indexable(files[path(target,x)])) entities.set(x.key,x);
  }
  const links = [...entities.values()].slice(0,5).map(x=>link(target,x));
  const sources = [...docs.values()].map((r,i)=>`<li><a href="${esc(r.url)}">${sourceName(r)} · document ${i+1}</a></li>`).join('');
  return '<details><summary>Vérifier ('+docs.size+')</summary>'+
    (links.length ? '<p>'+(entities.size>5?'Sélection de fiches':'Fiches liées')+' : '+links.join(', ')+'</p>' : '')+
    '<ul>'+sources+'</ul></details>';
}

// Des fonctions constatées dans des documents, pas une biographie ni un mandat actuel.
export function declaredRoles(rows, person, dir) {
  const groups = new Map();
  for (const r of rows) {
    const owner = r.owners?.[0], company = dir.companies.get(dir.keyOf(r));
    if (!owner || !company || dir.personOf(r,owner) !== person.key) continue;
    if (!groups.has(company.key)) groups.set(company.key,{company,from:r.date,to:r.date,roles:new Map(),example:r});
    const g = groups.get(company.key);
    if (r.date < g.from) g.from = r.date;
    if (r.date > g.to) {g.to = r.date;g.example=r;}
    for (const role of owner.roles || []) if (typeof role==='string' && role.trim() && !g.roles.has(role.trim())) g.roles.set(role.trim(),r);
  }
  return [...groups.values()].sort((a,b)=>b.to.localeCompare(a.to)||a.company.name.localeCompare(b.company.name));
}

export function addEntityHistories(files, dir, nowIso) {
  for (const [kind,map] of [['societe',dir.companies],['dirigeant',dir.people]]) for (const entity of map.values()) {
    const p = path(kind,entity), html = files[p];
    if (!indexable(html)) continue;
    const rows = historyRows(entity.rows.filter(r => kind === 'societe' ? dir.keyOf(r) === entity.key : r.owners?.[0] && dir.personOf(r,r.owners[0]) === entity.key),nowIso);
    if (!rows.length) continue;
    const months=monthlyHistory(rows), recent=months.slice(0,12);
    const body = '<section aria-label="Historique mensuel des déclarations"><h2 class="h2">Historique mensuel des déclarations</h2><p>Du '+rows.at(-1).date+' au '+rows[0].date+' dans les documents consultés. '+(months.length>12?'Douze dernières périodes source-mois observées. ':'')+'Les comptes portent sur les lignes distinctes, pas sur les ordres ou les positions détenues. Mois sans données non affichés. Montants bruts connus par devise, arrondis au centime par ligne, sans conversion. Les comptes incluent les lignes sans montant positif ou sans devise reconnue, les dérivés identifiés et les ventes signalées comme destinées au paiement de l’impôt. Les montants les excluent.</p><div class="tbl"><table><thead><tr><th>Mois d’opération</th><th>Source</th><th>Achats</th><th>Cessions</th><th>Autres</th><th>Documents distincts</th><th>Justificatifs</th></tr></thead><tbody>'+recent.map(b=>`<tr><td data-l="Mois">${b.month}</td><td data-l="Source">${b.source.toUpperCase()}</td>${sideCell(b,'achat','Achats')}${sideCell(b,'vente','Cessions')}<td data-l="Autres">${b.autre}</td><td data-l="Documents">${b.documents.size}</td><td data-l="Document">${references(b,kind,dir,files)}</td></tr>`).join('')+'</tbody></table></div><p><a href="/barometre-declarations/">Comparer avec le baromètre mensuel SEC et AMF</a> · <a href="/methode/">Méthode et limites</a>.</p></section>';
    const roles = kind==='dirigeant'?declaredRoles(rows,entity,dir).filter(g=>indexable(files[path('societe',g.company)])):[];
    const context = roles.length?'<section><h2 class="h2">Sociétés et fonctions déclarées</h2><p>Périodes des opérations lues par société, pas dates de prise ou de fin de fonction. Les fonctions sont reprises telles que déclarées et peuvent avoir changé.</p><ul>'+roles.slice(0,12).map(g=>'<li>'+link('societe',g.company)+' : '+g.from+' au '+g.to+' ; '+(g.roles.size?[...g.roles].slice(0,8).map(([role,r])=>esc(role)+' ('+doc(r)+')').join(', '):'fonction non précisée ('+doc(g.example)+')')+'</li>').join('')+'</ul></section>':'';
    files[p]=html.replace('</main>',()=>context+body+'</main>');
  }
}
