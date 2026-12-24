// Avis d'intention de vente déposés à la SEC (formulaire 144, règle 144 du Securities Act), format XML « edgarSubmission ».
// L'avis annonce un projet : ce n'est jamais une vente constatée. Une exécution n'est indiquée que si un formulaire 4
// du même déclarant (CIK) sur le même émetteur (CIK) a été lu par ailleurs.
// Vie privée : ni adresse, ni téléphone, ni signature ne sont lus. Le nom du vendeur n'est gardé que pour un dirigeant,
// un administrateur, un actionnaire de plus de 10 % ou une personne morale ; les proches et trusts privés ne sont pas nommés.
import { at, kid, kids, parseXML, txt } from './xml.mjs';
import { validCalendarDate } from './parse.mjs';
import { esc, fmtDate, fmtUSD } from './render.mjs';
import { layout } from './gabarit.mjs';

export const FORMS_144 = new Set(['144', '144/A']);
export const MAX_ATTEMPTS = 3;
const DAY = 86_400_000;
const PATH = /^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/(\d{1,10})\/(\d{18})\//;
const intFR = new Intl.NumberFormat('fr-FR');

const usDate = value => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  const iso = m && `${m[3]}-${m[1]}-${m[2]}`;
  return iso && validCalendarDate(iso) ? iso : null;
};
const positive = value => (/^\d{1,15}(\.\d{1,8})?$/.test(value) && Number(value) > 0 ? Number(value) : null);
const cik10 = value => (/^\d{1,10}$/.test(value || '') ? value.padStart(10, '0') : null);

// Chemin EDGAR de la soumission complète, à partir de n'importe quelle adresse du dépôt.
export function submissionPath(url, accession) {
  const m = PATH.exec(url || '');
  if (!m || !/^\d{10}-\d{2}-\d{6}$/.test(accession || '') || m[2] !== accession.replaceAll('-', '')) return null;
  return `edgar/data/${m[1]}/${accession}.txt`;
}

const RELATIVE = /family|spouse|child|relative|household/i;
const ENTITY = /\b(llc|l\.?l\.?c|lp|l\.?p|llp|inc|corp|corporation|ltd|limited|plc|gmbh|s\.?a|n\.?v|b\.?v|fund|funds|fundo|partners|partnership|capital|holdings?|foundation|bank|company)\b\.?/i;
const TRUST = /\b(trust|estate|ira|custodian)\b/i;

// Lien déclaré avec l'émetteur (champ en partie libre) : seules les qualités reconnues sont reprises.
export function sellerProfile(relationships, name) {
  const roles = [];
  let known = false;
  for (const r of relationships) {
    if (/^officer$|\b(ceo|cfo|president|chief)\b/i.test(r)) { known = true; roles.push('Dirigeant'); }
    else if (/^director$/i.test(r)) { known = true; roles.push('Administrateur'); }
    else if (/10\s?%/.test(r)) { known = true; roles.push('Actionnaire de plus de 10 %'); }
  }
  if (known) return { profile: 'dirigeant', name, roles: [...new Set(roles)] };
  if (relationships.some(r => RELATIVE.test(r))) return { profile: 'proche', name: null, roles: ['Proche d’un dirigeant'] };
  if (ENTITY.test(name) && !TRUST.test(name)) return { profile: 'autre', name, roles: ['Autre détenteur'] };
  return { profile: 'autre', name: null, roles: ['Autre détenteur'] };
}

const US_EXCHANGE = /nasd|nasdaq|nyse|new york stock|cboe|bats|\biex\b|otc|arca/i;

export function parseSubmission144(submission) {
  if (typeof submission !== 'string' || submission.length > 10_000_000) throw new Error('soumission EDGAR invalide');
  const xml = [...submission.matchAll(/<XML>([\s\S]*?)<\/XML>/g)].map(m => m[1].trim()).find(b => /<(?:\w+:)?edgarSubmission\b/.test(b));
  if (!xml) throw new Error('formulaire 144 sans document XML');
  const root = parseXML(xml, { maxLength: 5_000_000 });
  if (root.name !== 'edgarSubmission') throw new Error('formulaire 144 : racine edgarSubmission absente');
  const form = txt(at(root, 'headerData/submissionType'), 8);
  if (!FORMS_144.has(form)) throw new Error('formulaire 144 : type non pris en charge');
  const data = kid(root, 'formData');
  const info = kid(data, 'issuerInfo');
  const issuerCik = cik10(txt(kid(info, 'issuerCik'), 12));
  const issuerName = txt(kid(info, 'issuerName'), 160);
  if (!issuerCik || !issuerName) throw new Error('formulaire 144 : émetteur non identifiable');
  const name = txt(kid(info, 'nameOfPersonForWhoseAccountTheSecuritiesAreToBeSold'), 160);
  const relationships = kids(kid(info, 'relationshipsToIssuer'), 'relationshipToIssuer').map(n => txt(n, 120)).filter(Boolean);
  const seller = sellerProfile(relationships, name);

  const lines = kids(data, 'securitiesInformation').map(n => ({
    security: txt(kid(n, 'securitiesClassTitle'), 120) || null,
    shares: positive(txt(kid(n, 'noOfUnitsSold'), 30)),
    value: positive(txt(kid(n, 'aggregateMarketValue'), 30)),
    outstanding: positive(txt(kid(n, 'noOfUnitsOutstanding'), 30)),
    date: usDate(txt(kid(n, 'approxSaleDate'), 12)),
    exchange: txt(kid(n, 'securitiesExchangeName'), 60) || null,
  }));
  if (!lines.length) throw new Error('formulaire 144 : aucun titre déclaré');
  const all = key => lines.every(l => l[key] !== null);
  const sum = key => Math.round(lines.reduce((t, l) => t + l[key], 0) * 100) / 100;
  const oneClass = new Set(lines.map(l => l.security)).size === 1;
  const dates = lines.map(l => l.date).filter(Boolean).sort();
  const remarks = txt(kid(data, 'remarks'), 3000);
  const plan = usDate(txt(at(data, 'noticeSignature/planAdoptionDates/planAdoptionDate') || at(data, 'noticeSignature/planAdoptionDate'), 12));
  // Le formulaire ne porte pas de champ de devise : le dollar n'est affiché que pour une place américaine.
  const currency = lines.every(l => US_EXCHANGE.test(l.exchange || '')) ? 'USD' : null;
  // Montants impossibles à prendre tels quels : plus de titres que le capital, ou plus de 10 000 par titre.
  const doubtful = lines.some(l => (l.shares && l.outstanding && l.shares > l.outstanding) || (l.shares && l.value && l.value / l.shares > 10_000));

  const owner = submission.split(/REPORTING-OWNER:/)[1] || '';
  return {
    form,
    issuer: { cik: issuerCik, name: issuerName },
    seller: { ...seller, cik: seller.name ? cik10(/CENTRAL INDEX KEY:\s*(\d{1,10})/.exec(owner)?.[1]) : null },
    security: oneClass ? lines[0].security : 'Plusieurs catégories de titres',
    shares: oneClass && all('shares') ? sum('shares') : null,
    value: all('value') ? sum('value') : null,
    currency,
    doubtful,
    approxDate: dates[0] || null,
    planDate: plan,
    plan: Boolean(plan) || /10b5-1/i.test(remarks),
    tax: /(?:cover|satisfy|pay)[^.]{0,60}\b(?:tax|withholding)/i.test(remarks),
    filingDate: (d => (d ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : null))(/FILED AS OF DATE:\s*(\d{8})/.exec(submission)?.[1]),
  };
}

// Première cession du même déclarant sur le même émetteur, lue dans un formulaire 4, à partir de la date annoncée
// et dans les 90 jours. Aucune tolérance avant cette date : un dirigeant dépose parfois un avis par jour, et la vente
// de la veille relève de l'avis de la veille (constaté le 24 déc. 2026 sur Broadcom et Kinetik).
export function executedSale(notice, sales) {
  if (!notice.seller.cik || !notice.approxDate) return null;
  const from = Date.parse(notice.approxDate);
  const until = Date.parse(notice.approxDate) + 90 * DAY;
  return (sales.get(notice.issuer.cik + '|' + notice.seller.cik) || [])
    .find(r => Date.parse(r.date) >= from && Date.parse(r.date) <= until) || null;
}

export function salesIndex(insiders) {
  const index = new Map();
  for (const r of Object.values(insiders || {})) {
    if (r.source === 'amf' || r.direction !== 'vente' || !r.date || !r.issuer?.cik) continue;
    for (const o of r.owners || []) {
      const key = r.issuer.cik + '|' + o.cik;
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(r);
    }
  }
  for (const list of index.values()) list.sort((a, b) => a.date.localeCompare(b.date));
  return index;
}

// Avis lus, du plus récent au plus ancien, avec l'exécution éventuelle.
export function notices(state, nowIso, days = 30) {
  const day = nowIso.slice(0, 10);
  const since = new Date(Date.parse(day) - days * DAY).toISOString().slice(0, 10);
  const sales = salesIndex(state.insiders);
  return Object.values(state.notices144 || {})
    .filter(n => n.status === 'ok' && n.filingDate >= since && n.filingDate <= day)
    .map(n => {
      const sale = executedSale(n, sales);
      return { ...n, executed: sale ? { date: sale.date, url: sale.url } : null };
    })
    .sort((a, b) => b.filingDate.localeCompare(a.filingDate) || (b.value || 0) - (a.value || 0) || a.accession.localeCompare(b.accession));
}

// Classement par montant annoncé : dirigeants seulement, montant sûr en dollars, avis modificatifs et ventes pour l'impôt exclus.
export const ranking = (list, nowIso, days = 7) => {
  const since = new Date(Date.parse(nowIso.slice(0, 10)) - days * DAY).toISOString().slice(0, 10);
  return list.filter(n => n.filingDate >= since && n.form === '144' && n.seller.profile === 'dirigeant'
    && n.currency === 'USD' && n.value !== null && !n.doubtful && !n.tax).sort((a, b) => b.value - a.value);
};

// Forme compacte pour la home (dirigeants.json).
export const intentionsView = (state, nowIso) => ranking(notices(state, nowIso, 7), nowIso).slice(0, 5).map(n => ({
  issuer: n.issuer, seller: { name: n.seller.name, roles: n.seller.roles }, value: n.value, shares: n.shares,
  approxDate: n.approxDate, filingDate: n.filingDate, plan: n.plan, executed: n.executed, url: n.url,
}));

// File de lecture : dépôts vus dans le flux ou les index, non encore lus, du plus récent au plus ancien.
export function queue144(state, nowIso, days = 30) {
  const since = new Date(Date.parse(nowIso.slice(0, 10)) - days * DAY).toISOString().slice(0, 10);
  const seen = new Map();
  const known = state.notices144 || {};
  for (const r of [...Object.values(state.regulatoryFilings || {}), ...Object.values(state.filings || {})]) {
    if (!FORMS_144.has(r.form) || r.source !== 'sec' || !(r.filingDate >= since)) continue;
    const path = submissionPath(r.url, r.accession);
    const doc = known[r.accession];
    if (path && doc?.status !== 'ok' && !((doc?.attempts || 0) >= MAX_ATTEMPTS)) seen.set(r.accession, { accession: r.accession, path, filingDate: r.filingDate });
  }
  return [...seen.values()].sort((a, b) => b.filingDate.localeCompare(a.filingDate) || b.accession.localeCompare(a.accession));
}

// ---------------------------------------------------------------- pages
const sec = u => PATH.test(u || '');
const amount = n => (n.value === null ? 'non déclaré' : n.currency === 'USD' ? fmtUSD(n.value) : `${intFR.format(n.value)} (devise non précisée)`);

function table(list, { profiles, showCompany = true }) {
  const lines = list.map(n => {
    const slug = profiles.get(n.issuer.cik);
    const company = slug ? `<a href="/societe/${encodeURIComponent(slug)}/">${esc(n.issuer.name)}</a>` : esc(n.issuer.name);
    const flags = [n.form === '144/A' && 'avis modifié', n.plan && (n.planDate ? `plan 10b5-1 adopté le ${fmtDate(n.planDate)}` : 'plan 10b5-1 mentionné'),
      n.tax && 'vente pour régler l’impôt', n.doubtful && 'montant à vérifier dans le document'].filter(Boolean)
      .map(f => `<span class="flag">${esc(f)}</span>`).join('');
    const done = n.executed ? `Cession déclarée le ${sec(n.executed.url) ? `<a href="${esc(n.executed.url)}" rel="nofollow noopener">${esc(fmtDate(n.executed.date))}</a>` : esc(fmtDate(n.executed.date))}` : '<span class="muted">Aucun formulaire 4 correspondant lu</span>';
    return `<tr><td data-l="Dépôt">${esc(fmtDate(n.filingDate))}</td>${showCompany ? `<td data-l="Société">${company}</td>` : ''}
<td data-l="Vendeur">${n.seller.name ? esc(n.seller.name) + '<br>' : ''}<span class="muted small">${esc(n.seller.roles.join(', '))}</span></td>
<td data-l="Montant annoncé" class="num amt">${esc(amount(n))}${n.shares ? `<br><span class="muted small">${intFR.format(n.shares)} titres</span>` : ''}</td>
<td data-l="Vente envisagée">${n.approxDate ? 'vers le ' + esc(fmtDate(n.approxDate)) : 'date non lue'}${flags ? '<br>' + flags : ''}</td>
<td data-l="Suite">${done}</td>
<td data-l="Source">${sec(n.url) ? `<a href="${esc(n.url)}" rel="nofollow noopener">SEC</a>` : 'SEC'}</td></tr>`;
  });
  return `<div class="tbl"><table><thead><tr><th>Dépôt</th>${showCompany ? '<th>Société</th>' : ''}<th>Vendeur</th><th class="num">Montant annoncé</th><th>Vente envisagée</th><th>Suite</th><th>Source</th></tr></thead><tbody>${lines.join('\n')}</tbody></table></div>`;
}

export function addIntentions(files, dir, state, nowIso) {
  const list = notices(state, nowIso);
  const top = ranking(list, nowIso).slice(0, 20);
  const profiles = new Map();
  for (const c of dir.companies.values()) {
    const cik = c.source === 'sec' ? cik10(String(c.ids?.cik || '')) : null;
    if (cik && files['societe/' + c.slug + '/index.html']) profiles.set(cik, profiles.has(cik) ? null : c.slug);
  }
  const executed = list.filter(n => n.executed).length;
  const title = 'Intentions de vente des dirigeants à Wall Street';
  const description = 'Avis déposés à la SEC avant une cession (formulaire 144) : société, dirigeant, montant annoncé et date envisagée, avec le document officiel.';
  const body = `<h1>${title}</h1>
<p class="lead">Avant de céder des titres soumis à la règle 144, un dirigeant dépose un avis à la SEC. Il y indique le montant envisagé et une date approximative.</p>
${list.length ? `<div class="kpis"><div><b>${intFR.format(list.length)}</b><span>avis lus, déposés du ${esc(fmtDate(list.at(-1).filingDate))} au ${esc(fmtDate(list[0].filingDate))}</span></div><div><b>${intFR.format(executed)}</b><span>suivis d’une cession déclarée</span></div></div>
<h2 class="h2">Montants les plus élevés annoncés sur sept jours</h2>
${top.length ? table(top, { profiles }) : '<p class="muted">Aucun avis de dirigeant avec un montant exploitable sur sept jours.</p>'}
<h2 class="h2">Derniers avis déposés</h2>
<p class="muted small">${intFR.format(Math.min(100, list.length))} avis affichés sur ${intFR.format(list.length)}.</p>
${table(list.slice(0, 100), { profiles })}` : '<p>Aucun avis lu pour le moment.</p>'}
<h2 class="h2">Comment lire ces avis</h2>
<ul><li>Un avis annonce un projet. La vente peut être partielle, reportée ou ne pas avoir lieu.</li>
<li>La colonne « Suite » cite un formulaire 4 du même déclarant sur la même société, à partir de la date annoncée. Elle ne prouve pas que les titres vendus sont ceux de l’avis.</li>
<li>Le classement retient les dirigeants, administrateurs et actionnaires de plus de 10 %. Il écarte les ventes destinées à régler l’impôt, les avis modifiés et les montants douteux.</li>
<li>Les proches et les trusts privés ne sont pas nommés. Les montants sont ceux de l’avis, sans recalcul.</li>
<li>La couverture est partielle. <a href="/declarations-sec/">Registres SEC</a> · <a href="/analyses/plans-10b5-1-formulaire-144-sec/">Lire un formulaire 144</a> · <a href="/methode/">Méthode</a></li></ul>`;
  files['intentions-de-vente/index.html'] = layout({ root: '../', title: title + ' | Actualites.fr', description, canonicalPath: '/intentions-de-vente/', noindex: !list.length, body });
  if (!list.length) return { avis: 0, executes: 0 };

  const link = `<p><a href="/intentions-de-vente/">${title}</a></p></main>`;
  for (const f of ['societes/index.html', 'dirigeants/index.html', 'analyses/index.html', 'analyses/plans-10b5-1-formulaire-144-sec/index.html', 'declarations-sec/index.html', 'declarations-sec/formulaire-144/index.html']) {
    if (files[f]) files[f] = files[f].replace('</main>', () => link);
  }
  for (const f of ['llms.txt', 'llms-full.txt']) if (files[f]) files[f] += `\n- [${title}](https://actualites.fr/intentions-de-vente/)\n`;
  const byIssuer = new Map();
  for (const n of list) {
    const slug = profiles.get(n.issuer.cik);
    if (slug) byIssuer.set(slug, [...(byIssuer.get(slug) || []), n]);
  }
  for (const [slug, own] of byIssuer) {
    const f = 'societe/' + slug + '/index.html';
    files[f] = files[f].replace('</main>', () => `<h2 class="h2">Intentions de vente déposées sur 30 jours</h2>
<p class="muted small">Formulaires 144 : projets annoncés, distincts des cessions déclarées plus haut. <a href="/intentions-de-vente/">Toutes les intentions de vente</a></p>
${table(own.slice(0, 10), { profiles, showCompany: false })}</main>`);
  }
  return { avis: list.length, executes: executed };
}
