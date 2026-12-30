// Accueil servi avec les données du dernier relevé : remplit, à la construction, les blocs que site/assets/salle.mjs
// rafraîchit ensuite dans le navigateur. Les robots et assistants qui n'exécutent pas JavaScript lisent ainsi un contenu à jour.
// Mêmes identifiants, mêmes textes que salle.mjs. Un bloc sans donnée garde son contenu d'origine : rien n'est inventé.
import { esc } from './render.mjs';
import { scanLinks, scanOperations, scanOwner } from '../site/assets/liens-scan.mjs';

const DAY = 86_400_000;
const PARIS = { timeZone: 'Europe/Paris' };
const nf = new Intl.NumberFormat('fr-FR');
const money = (v, cur) => {
  const iso = /^[A-Z]{3}$/.test(cur || '');
  return typeof v !== 'number' ? '' : new Intl.NumberFormat('fr-FR', {
    ...(iso ? { style: 'currency', currency: cur } : {}), notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(v) + (cur && !iso ? ' ' + cur : '');
};
const heure = ms => {
  const [h, m] = new Date(ms).toLocaleTimeString('fr-FR', { ...PARIS, hour: '2-digit', minute: '2-digit' }).split(':');
  return `${Number(h)} h${m === '00' ? '' : ' ' + m}`;
};
const jour = ms => new Date(ms).toLocaleDateString('fr-FR', { ...PARIS, weekday: 'long', day: 'numeric', month: 'short' });
const jourParis = ms => new Date(ms).toLocaleDateString('fr-FR', { ...PARIS, day: 'numeric', month: 'short' });
const jourCourt = iso => (iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '');
const releve = iso => new Date(iso).toLocaleString('fr-FR', { ...PARIS, dateStyle: 'medium', timeStyle: 'short' });
const maj = iso => (iso ? ` Mis à jour le ${jour(Date.parse(iso))} à ${heure(Date.parse(iso))}.` : '');
const s = n => (n > 1 ? 's' : '');
const official = u => typeof u === 'string' && /^https:\/\/(www\.sec\.gov|bdif\.amf-france\.org)\//.test(u);
const clerk = u => typeof u === 'string' && /^https:\/\/disclosures-clerk\.house\.gov\/public_disc\//.test(u);
const lien = (u, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(u)}" rel="noopener">${label}</a>`;
const proche = name => { const m = /^(.*?)\s+personne\s+(?:étroitement\s+)?li[ée]e\s+à\s+(.+)$/i.exec(name || ''); return m ? 'Personne liée à ' + m[2] : name || 'Déclarant'; };
const effDate = r => (r.date && (!r.filingDate || r.date <= r.filingDate) ? r.date : r.filingDate || r.date);
const capital = t => (t ? t[0].toUpperCase() + t.slice(1) : t);

// Remplace le contenu de l'élément portant cet identifiant (balises du même nom imbriquées comprises).
export function remplir(html, id, contenu) {
  const m = new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\bid="${id}"[^>]*>`).exec(html);
  if (!m) throw new Error(`accueil : élément #${id} introuvable`);
  const debut = m.index + m[0].length;
  const re = new RegExp(`<(/?)${m[1]}\\b[^>]*>`, 'g');
  re.lastIndex = debut;
  let niveau = 1;
  for (let t; (t = re.exec(html));) {
    niveau += t[1] ? -1 : 1;
    if (niveau === 0) return html.slice(0, debut) + contenu + html.slice(t.index);
  }
  throw new Error(`accueil : élément #${id} non fermé`);
}

function rang(r, pages) {
  const cles = r.source === 'amf' ? ['fr:' + r.issuer?.lei, 'fr:isin:' + r.issuer?.isin] : ['us:' + r.issuer?.cik];
  const slug = cles.map(k => pages?.societes?.[k]).find(Boolean);
  const nom = esc(r.issuer?.name || 'Émetteur');
  const o = r.owners?.[0] || {};
  const meta = `${proche(o.name)}${o.roles?.length ? ', ' + o.roles[0] : ''} · ${jourCourt(effDate(r))}${r.lignes > 1 ? ` · ${r.lignes} ordres` : ''}${r.plan10b5_1 ? ' · plan 10b5-1' : ''}${(r.flags || []).includes('lie_plan') ? ' · liée à un plan' : ''} `;
  return `<li><span><b>${slug ? `<a href="societe/${esc(slug)}/">${nom}</a>` : nom}</b></span><span class="amt">${esc(money(r.value, r.source === 'amf' ? r.currency : 'USD'))}</span>` +
    `<span class="meta">${esc(meta)}${official(r.url) ? lien(r.url, r.source === 'amf' ? 'AMF' : 'SEC') : ''}</span></li>`;
}
const rangs = (rows, vide, pages) => (rows.length ? rows.slice(0, 8).map(r => rang(r, pages)).join('') : `<li class="empty">${vide}</li>`);

function signal(t) {
  const achat = t.direction === 'achat', eur = t.currency === 'EUR', o = t.owners?.[0] || {};
  const flag = x => `<span class="flag">${x}</span>`;
  return `<div class="sig"><span class="pill ${achat ? 'p-achat' : 'p-vente'}">${achat ? (t.codeLabel === 'Souscription' ? 'Souscription' : 'Achat') : 'Vente'}</span>` +
    `<span class="amt">${esc(money(t.value, eur ? 'EUR' : 'USD'))}</span><p><strong>${esc(t.issuer?.name || 'Émetteur')}</strong> · ${esc(proche(o.name) + (o.roles?.length ? ', ' + o.roles[0] : ''))} · ${eur ? 'Paris' : 'Wall Street'}</p>` +
    (t.lignes > 1 ? flag(t.lignes + ' ordres regroupés') : '') + ((t.flags || []).includes('lie_plan') ? flag('Liée à un plan d’actions de performance') : '') +
    (t.plan10b5_1 ? flag('Vente programmée (plan 10b5-1)') : '') + (official(t.url) ? lien(t.url, eur ? 'Déclaration AMF' : 'Dépôt SEC', 'small') : '') + '</div>';
}

// Plus gros avis d'intention de vente (formulaire 144) non encore suivi d'une cession : un projet, pas une vente.
const intention = a => `<div class="sig"><span class="pill p-intention">Intention de vente</span><span class="amt">${esc(money(a.value, 'USD'))}</span>` +
  `<p><strong>${esc(a.issuer?.name || 'Émetteur')}</strong> · ${esc((a.seller?.name || 'Déclarant') + (a.seller?.roles?.length ? ', ' + a.seller.roles[0] : ''))} · Wall Street</p>` +
  `${a.plan ? '<span class="flag">Plan 10b5-1 mentionné</span>' : ''}${official(a.url) ? lien(a.url, 'Avis SEC', 'small') : ''}</div>`;

const entity = (url, name) => url ? lien(url, esc(name), 'entity-link') : esc(name);
function operationScan(o, pages) {
  const links = scanLinks(pages, o.id, o.declarant);
  return `<strong>${entity(links.societe, o.name)}</strong>${o.declarant ? ' · ' + entity(links.declarant, o.declarant) : ''}<br>${esc((o.direction === 'vente' ? 'Vente' : 'Achat') + ' · ' + money(o.value, o.currency) + ' · ' + jourCourt(o.date))}`;
}
function verdict(e, pages) {
  const t = Date.parse(e.at);
  const name = scanOwner(e.declarant);
  const links = scanLinks(pages, e.id, name);
  return `<li><time datetime="${esc(e.at)}">${jourParis(t)} ${heure(t)}</time><div class="who"><span class="srcb">${esc(e.source)}</span><b>${entity(links.societe, e.societe || 'Émetteur')}</b>${name ? ' · ' + entity(links.declarant, name) : ''}<br>` +
    `<span class="verdict v-${esc(e.type || 'autre')}">${esc(e.texte || '')}</span>${(e.alertes || []).slice(0, 2).map(a => `<span class="alerte">${esc(a)}</span>`).join('')}${official(e.url) ? ' ' + lien(e.url, 'document', 'small') : ''}</div>` +
    `<span class="amt">${esc(money(e.montant, e.devise))}</span></li>`;
}

// Mêmes règles de lecture que salle.mjs pour les titres des élus.
const nomActif = a => String(a || '').replace(/\s+-\s+.*$/, '').replace(/\s+(Class [A-Z]\s+)?(Common Stock|Ordinary Shares|Common Shares)\b.*$/i, '')
  .replace(/,?\s+(Inc\.?|Incorporated|Corporation|Corp\.?|Company|plc|Ltd\.?)(\s.*)?$/i, '').trim();
const titreLibre = a => {
  if (!/^U\.?S\.?\s+Treas/i.test(a || '')) return a;
  const m = /Mat\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i.exec(a);
  return 'Bons du Trésor américain' + (m ? ` (échéance ${m[2]}/${m[1]}/${m[3]})` : '');
};
const fourchette = o => (typeof o.min !== 'number' ? 'montant non lu' : o.plus || typeof o.max !== 'number' ? `plus de ${nf.format(o.min)} $` : `${nf.format(o.min)} à ${nf.format(o.max)} $`);
const elu = o => `<li><span>${o.ticker ? `<b>${esc(o.ticker)}</b> ${esc(nomActif(o.actif))}` : `<b>${esc(titreLibre(o.actif))}</b>`}</span><span class="amt">${esc(fourchette(o))}</span>` +
  `<span class="meta">${esc(`${o.membre}${o.etat ? ' (' + o.etat + ')' : ''}${o.detenteur && o.detenteur !== 'l’élu' ? ', détenu par : ' + o.detenteur : ''}, opération du ${jourCourt(o.date)}, déclarée le ${jourCourt(o.filingDate)}${o.tardive ? ', plus de 45 jours après' : ''} `)}${clerk(o.url) ? lien(o.url, 'PDF') : ''}</span></li>`;

export function accueilStatique(html, { dirigeants: d, journal: j, elus: e, milliardaires: m, pages } = {}) {
  let h = html;
  const set = (id, contenu) => { h = remplir(h, id, contenu); };
  if (Array.isArray(d?.ventes) && Array.isArray(d.achats) && d.generatedAt) {
    const fr = d.france || {}, jours = d.fenetreJours || 7;
    const une = [...d.ventes.slice(0, 2), ...d.achats.slice(0, 1), ...(fr.ventes || []).slice(0, 1), ...(fr.achats || []).slice(0, 1)];
    if (une.length >= 3) {
      const blocs = une.map(signal);
      const avis = (d.intentions || []).find(i => !i.executed);
      if (avis) blocs.splice(1, 0, intention(avis));
      set('today-list', blocs.join('\n'));
      set('today-source', `Wall Street et Paris · plus grosses opérations sur ${jours} jours · mis à jour le ${releve(d.generatedAt)}`);
    }
    set('us-ventes', rangs(d.ventes, 'Aucune vente déclarée sur la période.', pages));
    set('us-achats', rangs(d.achats, 'Aucun achat déclaré sur la période.', pages));
    set('us-src', `Formulaires 4 déposés à la SEC sur les ${jours} derniers jours, montants tels que déclarés, en dollars. Achats automatiques (ESPP, dividendes) et remises d’actions écartés.${maj(d.generatedAt)}`);
    if (Array.isArray(fr.ventes) && Array.isArray(fr.achats)) {
      set('fr-ventes', rangs(fr.ventes, 'Aucune cession déclarée sur la période.', pages));
      set('fr-achats', rangs(fr.achats, 'Aucun achat déclaré sur la période.', pages));
      set('fr-src', `Déclarations publiées par l’AMF sur les ${jours} derniers jours, montants tels que déclarés. Remises d’actions de performance et allers-retours écartés.${maj(d.generatedAt)}`);
    }
    const chiffres = [d.couverture?.documentsLus, fr.declarationsLues, fr.tardives?.length, fr.remises?.length];
    if (chiffres.every(v => typeof v === 'number')) {
      ['st-sec', 'st-amf', 'st-tard', 'st-rem'].forEach((id, i) => set(id, nf.format(chiffres[i]) + (i > 1 && chiffres[i] >= 20 ? '+' : '')));
      set('st-src', `Lus sur les 30 derniers jours. Relevé publié le ${releve(d.generatedAt)}.`);
    }
  }
  const ops = scanOperations(d).sort((a, b) => b.value - a.value);
  if (ops.length) {
    set('radar-detail', operationScan(ops[0], pages));
    set('radar-operations', ops.map(o => '<li>' + operationScan(o, pages) + '</li>').join(''));
  }
  if (j?.entrees?.length && j.generatedAt) {
    const p = j.passage || {}, n = p.nouvellesOperations ?? 0;
    set('journal', [...j.entrees].sort((a, b) => b.at.localeCompare(a.at) || (b.montant || 0) - (a.montant || 0)).slice(0, 16).map(e => verdict(e, pages)).join('\n'));
    if (p.at) set('j-src', `Dernier passage le ${jour(Date.parse(p.at))} à ${heure(Date.parse(p.at))} : ${n} nouvelle${s(n)} opération${s(n)} lue${s(n)}. Les verdicts les plus récents d’abord.`);
    const recents = j.entrees.filter(x => ['vente', 'achat'].includes(x.type) && typeof x.montant === 'number' && Date.parse(x.at) >= Date.parse(j.generatedAt) - DAY)
      .sort((a, b) => b.montant - a.montant).slice(0, 8);
    // Trop peu de dépôts dans les dernières 24 h : les plus récents, avec leur date, plutôt que d'anciens exemples.
    const bandeau = recents.length >= 3 ? recents : j.entrees.filter(x => ['vente', 'achat'].includes(x.type) && typeof x.montant === 'number').sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
    if (bandeau.length) set('ticker', bandeau.map(x => `<span><b>${jourCourt(x.publie)}</b><i>${esc(x.source)}</i>${esc(`${x.societe} : ${proche(x.declarant)}, ${(x.texte || '').toLowerCase()} ${money(x.montant, x.devise)}`)}</span>`).join('\n'));
  }
  if (e?.generatedAt && e.achatsRecents?.length + e.ventesRecents?.length) {
    set('el-achats', e.achatsRecents.map(elu).join('') || '<li class="empty">Aucun achat dans les derniers rapports lus.</li>');
    set('el-ventes', e.ventesRecents.map(elu).join('') || '<li class="empty">Aucune vente dans les derniers rapports lus.</li>');
    set('el-n', nf.format(e.achats + e.ventes));
    set('el-tard', nf.format(e.rapportsTardifs || 0));
    if (e.titres?.length) set('el-titres', '<span class="muted">Les plus échangés : </span>' + esc(e.titres.slice(0, 4).map((x, i) => (i === 0
      ? `${x.ticker} (${x.acheteurs} élu${s(x.acheteurs)} acheteur${s(x.acheteurs)}, ${x.vendeurs} vendeur${s(x.vendeurs)})` : `${x.ticker} (${x.acheteurs} et ${x.vendeurs})`)).join(', ')));
    set('el-src', `Rapports déposés par les membres de la Chambre des représentants et du Sénat (STOCK Act), montants par fourchette légale, ${e.jours} derniers jours.${maj(e.generatedAt)}`);
  }
  if (m?.generatedAt && m.declarations?.length) {
    set('mi-decl', m.declarations.slice(0, 5).map(x => `<li><span><b>${esc(x.nom)}</b>${x.rang ? ` <small class="muted">n° ${x.rang} Forbes</small>` : ''}</span>` +
      `<span class="amt">${esc(typeof x.valeur === 'number' ? money(x.valeur, x.devise) : typeof x.titres === 'number' ? nf.format(x.titres) + ' titres' : '')}</span>` +
      `<span class="meta">${esc(`${x.conjointe ? capital(x.conjointe) + ' : ' : ''}${x.nature}${x.societe ? ', ' + x.societe : ''}${x.sens ? ' (' + x.sens + ')' : ''}, ${jourCourt(x.date)} `)}${official(x.url) ? lien(x.url, /amf/.test(x.url) ? 'AMF' : 'SEC') : ''}</span></li>`).join(''));
    const total = g => g.venteMontants?.USD || g.venteMontants?.EUR || 0;
    if (m.groupes?.length) set('mi-groupes', [...m.groupes].sort((a, b) => total(b) - total(a)).slice(0, 5).map(g => {
      const cur = g.venteMontants?.USD !== undefined ? 'USD' : 'EUR';
      return `<li><span><b>${g.slug ? `<a href="societe/${esc(g.slug)}/">${esc(g.nom)}</a>` : esc(g.nom)}</b></span><span class="amt">${g.cessions ? esc(money(g.venteMontants?.[cur], cur)) : ''}</span>` +
        `<span class="meta">${g.cessions} cession${s(g.cessions)} déclarée${s(g.cessions)}, ${g.achats ? `${g.achats} achat${s(g.achats)}` : 'aucun achat'}</span></li>`;
    }).join(''));
    set('mi-src', `Ventes, achats et donations déclarés par les 200 premières fortunes du classement Forbes (${m.suivis} reliées à un déclarant officiel), et ce que vendent les dirigeants de leurs groupes.${maj(m.generatedAt)}`);
  }
  return h;
}
