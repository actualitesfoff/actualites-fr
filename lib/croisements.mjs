// Registres croisés : pour chaque fortune rattachée à une société cotée, ce qu'elle déclare, ce que font les autres
// dirigeants de ses sociétés, les élus américains qui échangent le même titre et les avis de vente déposés.
// Aucun texte généré par IA, aucun cours de marché : chaque nombre vient d'une déclaration lue ou d'un calcul décrit.
//  - Valeur indicative d'un don : la SEC n'exige pas de prix. On applique le prix qu'un déclarant a inscrit pour la
//    même société et la même catégorie de titres, à cinq jours au plus. Sans prix proche, aucune valeur.
//  - Dépôt conjoint avec un fonds : montré, jamais compté comme une opération personnelle ni rapporté à la fortune.
//  - Élus (STOCK Act) : pages publiques gratuites seulement (5 U.S.C. § 13107(c)), absents du CSV.
// Sorties : fortunes-croisees/ (synthèse et CSV) et croisements/<fiche>.txt, fragments insérés par site/_worker.js
// dans les fiches de l'ancien site, dont le dépôt n'est pas modifié.
import { esc, fmtDate, ownerDisplayName } from './render.mjs';
import { layout } from './gabarit.mjs';
import { effectiveDate } from './form4.mjs';
import { notices } from './form144.mjs';
import { billionaireOf } from './milliardaires.mjs';
import { currencyOf, money, officialURL, operations, sourceName } from './pages.mjs';

const DAY = 86_400_000;
const ECART_PRIX = 5;
const PART_LIGNE = 0.05; // sous 5 % de la fortune estimée, une ligne isolée tromperait plus qu'elle n'informe
const intFR = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const mdFR = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const pctFR = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumSignificantDigits: 2 });
// Autres symboles d'un même émetteur, constatés dans les rapports des élus.
const SYMBOLES = { GOOGL: ['GOOG'], GOOG: ['GOOGL'], 'BRK.A': ['BRK.B'], 'BRK.B': ['BRK.A'], FOX: ['FOXA'], FOXA: ['FOX'] };
const s = (n, mot, pluriel = mot + 's') => `${intFR.format(n)} ${n > 1 ? pluriel : mot}`;
const ecart = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY;
const de = nom => (/^[AEIOUYÉÈÎ]/i.test(nom) ? 'd’' : 'de ');
const jourMoins = (iso, n) => new Date(Date.parse(iso.slice(0, 10)) - n * DAY).toISOString().slice(0, 10);
const classe = v => String(v || '').toLowerCase().replace(/,?\s*(?:\$\s?[\d.]+\s*)?par value.*$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const grand = (v, d = 'USD') => { const u = d === 'EUR' ? '€' : '$'; return v >= 1e9 ? mdFR.format(v / 1e9) + ' Md' + u : v >= 1e6 ? mdFR.format(v / 1e6) + ' M' + u : money(v, d); };

// Prix déclarés (ventes, achats, retenues d'impôt) par société et catégorie de titres.
export function prixDeclares(rows) {
  const index = new Map();
  for (const r of rows) {
    const date = effectiveDate(r) || r.date;
    if (r.source === 'amf' || currencyOf(r) !== 'USD' || !['S', 'P', 'F'].includes(r.code) || !(r.price > 0) || !(r.shares > 0) || !date || !r.issuer?.cik) continue;
    const k = r.issuer.cik + '|' + classe(r.security);
    if (!index.has(k)) index.set(k, []);
    index.get(k).push({ date, prix: r.price, titres: r.shares, url: r.url });
  }
  return index;
}
// Prix moyen pondéré du jour déclaré le plus proche.
export function prixProche(index, row, date) {
  const list = (index.get(row.issuer?.cik + '|' + classe(row.security)) || []).filter(p => ecart(p.date, date) <= ECART_PRIX);
  if (!list.length) return null;
  const jour = list.reduce((a, b) => (ecart(b.date, date) < ecart(a.date, date) || (ecart(b.date, date) === ecart(a.date, date) && b.date > a.date) ? b : a)).date;
  const meme = list.filter(p => p.date === jour);
  const titres = meme.reduce((t, p) => t + p.titres, 0);
  return { date: jour, prix: meme.reduce((t, p) => t + p.prix * p.titres, 0) / titres, url: meme[0].url };
}

// « FINANCIERE AGACHE société anonyme » : la forme sociale n'aide pas le lecteur.
const nomCourt = nom => String(nom).replace(/\s+(?:société (?:anonyme|par actions simplifiée|en commandite par actions)|SAS|SA)$/i, '');
const TECHNIQUES = new Set(['C', 'M', 'X', 'O']);
const conjointe = d => /^déclaration conjointe/.test(d.declarant || '');

export function croiser({ md, dir, links, state, nowIso }) {
  const rows = [...dir.companies.values()].flatMap(c => c.rows);
  const prix = prixDeclares(rows);
  const depuis90 = jourMoins(nowIso, 90);
  const depuis365 = jourMoins(nowIso, 365);
  const jour = nowIso.slice(0, 10);
  const parTicker = new Map();
  for (const r of Object.values(state.congres || {})) {
    if (!r.ticker || !r.member?.name || !['achat', 'vente'].includes(r.direction) || !(r.date >= depuis365 && r.date <= jour) || r.date > r.filingDate) continue;
    if (!parTicker.has(r.ticker)) parTicker.set(r.ticker, []);
    parTicker.get(r.ticker).push(r);
  }
  const avis = notices(state, nowIso);

  // Nom d'usage du référentiel (« SpaceX ») plutôt que la raison sociale en capitales de la SEC.
  const usage = new Map(md.groupes.filter(g => g.slug).map(g => [g.slug, g.nom]));
  const nommer = r => { const c = dir.companies.get(dir.keyOf(r)); return c ? { slug: c.slug, name: usage.get(c.slug) || c.name } : null; };

  const fortunes = [];
  for (const b of md.forbes) {
    const ciks = new Set([...links.secByCik].filter(([, n]) => n === b.name).map(([c]) => c));
    const toutes = md.declarations.filter(d => d.name === b.name);
    const operationsDeclarees = toutes.filter(d => !TECHNIQUES.has(d.row.code) || (d.row.table === 'action' && d.value > 0)).map(d => {
      const ref = d.value === null && d.row.code === 'G' && typeof d.shares === 'number' ? prixProche(prix, d.row, d.date) : null;
      return { ...d, conjointe: conjointe(d), societe: nommer(d.row),
        indicatif: ref ? { valeur: d.shares * ref.prix, ...ref } : null,
        caritatif: d.row.code === 'G' && (d.row.notes || []).some(n => /charit|non-?profit|501\(c\)/i.test(n.text || '')) };
    });
    const perso = operationsDeclarees.filter(d => !d.conjointe && d.row.source !== 'amf');
    const cessions = perso.filter(d => d.row.code === 'S' && d.value > 0 && currencyOf(d.row) === 'USD');
    const dons = perso.filter(d => d.row.code === 'G');
    const somme = (l, f) => l.reduce((t, x) => t + (f(x) || 0), 0);

    // Plus grosse ligne de titres encore détenue après la dernière opération récente, au prix déclaré le plus proche.
    const lignes = new Map();
    for (const r of rows) {
      const date = effectiveDate(r) || r.date;
      if (r.source === 'amf' || r.table !== 'action' || !(r.sharesAfter > 0) || !r.owners?.[0] || !ciks.has(r.owners[0].cik) || !(date >= depuis90 && date <= jour)) continue;
      const k = [r.issuer.cik, classe(r.security), r.ownership, r.ownershipNature].join('|');
      const p = lignes.get(k);
      if (!p || date > p.date || (date === p.date && (r.filingDate > p.row.filingDate || (r.filingDate === p.row.filingDate && r.index > p.row.index)))) lignes.set(k, { row: r, date });
    }
    const restant = [...lignes.values()].map(l => ({ ...l, ref: prixProche(prix, l.row, l.date) })).filter(l => l.ref)
      .map(l => ({ ...l, nom: nommer(l.row)?.name || l.row.issuer.name, titres: l.row.sharesAfter, valeur: l.row.sharesAfter * l.ref.prix })).sort((x, y) => y.valeur - x.valeur).find(l => l.valeur >= PART_LIGNE * b.netWorthUsdBn * 1e9) || null;

    const derniereVente = cessions.map(d => ({ date: d.date, cle: dir.keyOf(d.row) })).sort((x, y) => y.date.localeCompare(x.date))[0] || null;
    const groupes = md.groupes.filter(g => g.slug && g.milliardaires.includes(b.name)).map(g => {
      const c = [...dir.companies.values()].find(x => x.slug === g.slug);
      const autres = operations(c.rows).main.filter(o => (o.source === 'amf' ? billionaireOf(o, links) !== b.name : !(o.owners || []).some(x => ciks.has(x.cik))));
      const recents = autres.filter(o => { const d = effectiveDate(o); return d >= depuis90 && d <= jour; });
      const cote = sens => {
        const m = new Map();
        for (const o of recents.filter(x => x.direction === sens)) {
          const k = dir.personOf(o, o.owners[0]);
          const p = m.get(k) || { nom: ownerDisplayName(o.owners[0]), slug: dir.people.get(k)?.slug || null, valeur: 0, devise: currencyOf(o) };
          p.valeur += o.value || 0;
          m.set(k, p);
        }
        return [...m.values()].sort((x, y) => y.valeur - x.valeur);
      };
      const t = c.ids?.ticker;
      const ops = t ? [t, ...(SYMBOLES[t] || [])].flatMap(x => parTicker.get(x) || []) : [];
      const elus = sens => new Set(ops.filter(r => r.direction === sens).map(r => r.member.name)).size;
      const avisGroupe = avis.filter(n => n.issuer?.cik && n.issuer.cik === g.cik && n.form === '144');
      return { nom: g.nom, slug: g.slug, source: c.rows[0].source, vendeurs: cote('vente'), acheteurs: cote('achat'),
        autour: derniereVente?.cle === c.key ? new Set(autres.filter(o => o.direction === 'vente' && ecart(effectiveDate(o), derniereVente.date) <= 30).map(o => dir.personOf(o, o.owners[0]))).size : null,
        elus: { achat: elus('achat'), vente: elus('vente'), dernier: ops.map(r => r.date).sort().at(-1) || null },
        avis: { n: avisGroupe.length, montant: somme(avisGroupe.filter(n => n.currency === 'USD' && !n.doubtful), n => n.value) } };
    }).filter(g => g.vendeurs.length || g.acheteurs.length || g.elus.achat || g.elus.vente || g.avis.n);
    if (!operationsDeclarees.length && !groupes.length) continue;
    const fonds = operationsDeclarees.filter(d => d.conjointe && d.row.code === 'S' && d.value > 0 && currencyOf(d.row) === 'USD');
    // France : achats payés déclarés par la famille ou ses sociétés, par émetteur ; nantissements.
    const francaises = operationsDeclarees.filter(d => d.row.source === 'amf');
    const acquisitions = [...francaises.filter(d => d.value > 0 && currencyOf(d.row) === 'EUR' && (d.row.direction === 'achat' || d.row.codeLabel === 'Acquisition hors marché'))
      .reduce((m, d) => { const k = dir.keyOf(d.row); return m.set(k, [...(m.get(k) || []), d]); }, new Map()).values()].map(l => ({
      societe: l[0].societe, n: l.length, valeur: somme(l, d => d.value), titres: somme(l, d => d.shares), debut: l.map(d => d.dateDebut).sort()[0], fin: l.map(d => d.date).sort().at(-1),
      declarants: [...new Set(l.map(d => nomCourt(d.row.owners[0].name)))],
      couverture: l.some(d => (d.row.notes || []).some(n => /contrat de couverture|options de vente/i.test(n.text || ''))) }));
    const nantis = francaises.filter(d => /nantissement/i.test(d.row.codeLabel || ''));
    const totalCessions = somme(cessions, d => d.value);
    fortunes.push({ b, operations: operationsDeclarees, cessions: { n: cessions.length, valeur: totalCessions, part: totalCessions / (b.netWorthUsdBn * 1e9) },
      dons: { n: dons.length, chiffres: dons.filter(d => d.indicatif).length, valeur: somme(dons, d => d.indicatif?.valeur) },
      fonds: { n: fonds.length, valeur: somme(fonds, d => d.value) }, identifiee: ciks.size > 0 || francaises.length > 0, acquisitions, nantis: { n: nantis.length, dernier: nantis[0] || null }, restant, derniereVente, groupes, dernier: operationsDeclarees[0]?.date || null });
  }
  return { nowIso, fortunes };
}

const lienSociete = (c, nom) => (c?.slug ? `<a href="/societe/${encodeURIComponent(c.slug)}/">${esc(c.name || nom)}</a>` : esc(nom || ''));
const source = r => { const u = officialURL(r.url); return u ? `<a href="${esc(u)}" rel="nofollow noopener">${sourceName(r)}</a>` : sourceName(r); };
const sommes = l => {
  const t = {};
  for (const p of l) if (p.devise && p.valeur > 0) t[p.devise] = (t[p.devise] || 0) + p.valeur;
  return Object.entries(t).map(([d, v]) => (d === 'USD' || d === 'EUR' ? grand(v, d) : money(v, d))).join(' et ');
};
const valeurOp = d => (d.value > 0 ? esc(money(d.value, currencyOf(d.row), d.row.currency))
  : d.indicatif ? `environ ${esc(grand(d.indicatif.valeur))}<br><small>calcul : prix déclaré le ${esc(fmtDate(d.indicatif.date))}</small>` : '<small>sans prix déclaré</small>');
const mentions = d => [d.declarant && nomCourt(d.declarant), d.caritatif && 'bénéficiaire caritatif selon la note',
  d.row.plan10b5_1 && 'plan 10b5-1 mentionné', d.row.ownership === 'indirecte' && 'détention indirecte'].filter(Boolean).join(', ');

export function tableOperations(list, { fortune = false } = {}) {
  return `<div class="tbl"><table><thead><tr><th>Date</th>${fortune ? '<th>Fortune</th>' : ''}<th>Société</th><th>Opération</th><th class="num">Titres</th><th class="num">Montant</th><th>Source</th></tr></thead><tbody>${list.map(d => `<tr>
<td data-l="Date">${esc(fmtDate(d.date))}</td>${fortune ? `<td data-l="Fortune"><a href="${esc(d.b.url)}">${esc(d.b.display)}</a></td>` : ''}<td data-l="Société">${lienSociete(d.societe, d.row.issuer?.name)}</td>
<td data-l="Opération">${esc(d.row.codeLabel || d.row.code || '')}${mentions(d) ? `<br><small>${esc(mentions(d))}</small>` : ''}</td>
<td data-l="Titres" class="num">${typeof d.shares === 'number' ? intFR.format(d.shares) : 'n.d.'}</td><td data-l="Montant" class="num">${valeurOp(d)}</td><td data-l="Source">${source(d.row)}</td></tr>`).join('')}</tbody></table></div>`;
}

export function constats(f) {
  const out = [];
  if (f.cessions.n) out.push(`<b>${esc(grand(f.cessions.valeur))}</b> de cessions déclarées, soit ${esc(pctFR.format(f.cessions.part))} de la fortune estimée par Forbes au 1er mars 2026.`);
  for (const a of f.acquisitions) out.push(`<b>${esc(grand(a.valeur, 'EUR'))}</b> d’acquisitions déclarées sur ${lienSociete(a.societe)} (${intFR.format(a.titres)} titres, ${s(a.n, 'opération')}, ${a.debut === a.fin ? `le ${esc(fmtDate(a.fin))}` : `du ${esc(fmtDate(a.debut))} au ${esc(fmtDate(a.fin))}`}). ${a.declarants.length > 1 ? 'Déclarants' : 'Déclarant'} : ${esc(a.declarants.join(', '))}.${a.couverture ? ' Une couverture par options accompagne ces achats, selon la déclaration.' : ''}`);
  if (f.nantis.n) out.push(`<b>${s(f.nantis.n, 'nantissement')}</b> ${f.nantis.n > 1 ? 'déclarés' : 'déclaré'}, ${f.nantis.n > 1 ? 'le dernier ' : ''}le ${esc(fmtDate(f.nantis.dernier.date))} par ${esc(nomCourt(f.nantis.dernier.row.owners[0].name))}. Des titres nantis servent de garantie, ils ne sont pas vendus.`);
  if (f.fonds.n) out.push(`<b>${esc(grand(f.fonds.valeur))}</b> de ${f.fonds.n > 1 ? 'ventes déclarées' : 'vente déclarée'} conjointement avec des fonds (${s(f.fonds.n, 'opération')}). Ces titres appartiennent aux fonds : ce n’est pas une cession personnelle.`);
  if (f.dons.chiffres) out.push(`<b>Environ ${esc(grand(f.dons.valeur))}</b> de titres donnés ou transmis (${f.dons.chiffres === f.dons.n ? s(f.dons.n, 'opération') : `${s(f.dons.chiffres, 'opération')} ${f.dons.chiffres > 1 ? 'chiffrables' : 'chiffrable'} sur ${f.dons.n}`}). La déclaration ne donne pas de prix : nous appliquons celui inscrit par un déclarant de la même société à une date proche.`);
  if (f.restant) out.push(`<b>${intFR.format(f.restant.titres)} titres ${esc(f.restant.nom)}</b> figuraient encore sur sa principale ligne chiffrable${f.restant.row.ownership === 'indirecte' ? ' (détention indirecte)' : ''} au ${esc(fmtDate(f.restant.date))}, soit environ ${esc(grand(f.restant.valeur))} au prix déclaré le ${esc(fmtDate(f.restant.ref.date))}. Forbes estimait la fortune entière à ${esc(mdFR.format(f.b.netWorthUsdBn))} Md$ au 1er mars.`);
  for (const g of f.groupes) {
    const nom = `<a href="/societe/${encodeURIComponent(g.slug)}/">${esc(g.nom)}</a>`;
    const autre = n => s(n, f.identifiee ? 'autre déclarant' : 'déclarant', f.identifiee ? 'autres déclarants' : 'déclarants');
    const qui = l => l.slice(0, 3).map(p => (p.slug ? `<a href="/dirigeant/${encodeURIComponent(p.slug)}/">${esc(p.nom)}</a>` : esc(p.nom))).join(', ');
    if (g.vendeurs.length) out.push(`<b>${autre(g.vendeurs.length)}</b> ${de(g.nom)}${nom} ${g.vendeurs.length > 1 ? 'ont' : 'a'} vendu sur 90 jours${sommes(g.vendeurs) ? `, pour ${esc(sommes(g.vendeurs))}` : ''}${g.autour ? `, dont ${intFR.format(g.autour)} dans les 30 jours autour de sa dernière cession` : ''}. ${g.vendeurs.length > 1 ? 'Principaux montants' : 'Déclarant'} : ${qui(g.vendeurs)}.`);
    if (g.acheteurs.length) out.push(`<b>${autre(g.acheteurs.length)}</b> ${de(g.nom)}${nom} ${g.acheteurs.length > 1 ? 'ont' : 'a'} acheté sur 90 jours${sommes(g.acheteurs) ? `, pour ${esc(sommes(g.acheteurs))}` : ''}.`);
    if (g.avis.n) out.push(`<b>${s(g.avis.n, 'avis', 'avis')}</b> de vente (formulaire 144) sur ${nom} en 30 jours${g.avis.montant ? `, ${esc(grand(g.avis.montant))} annoncés` : ''}. <a href="/intentions-de-vente/">Voir les avis</a>`);
    const elus = [[g.elus.achat, 'achat'], [g.elus.vente, 'vente']].filter(([n]) => n).map(([n, mot]) => `${s(n, 'élu', 'élus')} ${n > 1 ? 'ont' : 'a'} déclaré ${mot === 'achat' ? 'un achat' : 'une vente'}`).join(' et ');
    if (elus) out.push(`<b>Au Congrès américain</b>, sur douze mois : ${elus} du titre ${nom}, pour leur compte ou celui d’un proche. <a href="/elus/">Voir les élus</a>`);
  }
  return out;
}

// Huit lignes au plus : les opérations chiffrées d'abord, pour qu'une série de remises d'actions ne les masque pas.
export function apercu(ops, max = 8) {
  if (ops.length <= max) return ops;
  const chiffrees = ops.filter(d => d.value > 0 || d.indicatif).slice(0, 5);
  const autres = ops.filter(d => !chiffrees.includes(d)).slice(0, max - chiffrees.length);
  return ops.filter(d => chiffrees.includes(d) || autres.includes(d));
}

export function fragment(f, nowIso) {
  return `<section class="bio-section croisement" id="registres"><div class="bio-section-head"><p class="bio-eyebrow">Registres officiels</p><h2>Ce que disent les déclarations autour ${de(f.b.display)}${esc(f.b.display)}</h2><p>Déclarations lues à la SEC, à l’AMF et au Congrès américain, relevé du ${esc(fmtDate(nowIso))}.</p></div>
${constats(f).length ? `<ul class="constats">${constats(f).map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
${f.operations.length ? `<h3>Ses dernières opérations déclarées</h3>${tableOperations(apercu(f.operations))}` : ''}
<p class="small">Lecture partielle : seules les déclarations présentes dans notre collecte sont comptées. Des opérations proches dans le temps ne prouvent aucune concertation. Une déclaration conjointe porte sur des titres détenus par un fonds. <a href="/fortunes-croisees/">Comparer avec les autres fortunes et lire la méthode</a></p></section>
`;
}

export function synthese({ fortunes, nowIso }) {
  const ops = fortunes.flatMap(f => f.operations.map(d => ({ ...d, b: f.b }))).sort((a, b) => b.date.localeCompare(a.date));
  const dons = ops.filter(d => d.indicatif && !d.conjointe).sort((a, b) => b.indicatif.valeur - a.indicatif.valeur);
  const ventes = fortunes.filter(f => f.cessions.n).sort((a, b) => b.cessions.valeur - a.cessions.valeur);
  const achats = fortunes.flatMap(f => f.acquisitions.map(a => ({ f, a }))).sort((x, y) => y.a.valeur - x.a.valeur);
  const nomF = f => `<a href="${esc(f.b.url)}#registres">${esc(f.b.display)}</a>`;
  const groupes = fortunes.flatMap(f => f.groupes.map(g => ({ f, g }))).sort((a, b) => b.g.vendeurs.length - a.g.vendeurs.length || (b.g.elus.achat + b.g.elus.vente) - (a.g.elus.achat + a.g.elus.vente));
  const parGroupe = [...groupes.reduce((m, x) => m.set(x.g.slug, [...(m.get(x.g.slug) || []), x]), new Map()).values()];
  const body = `<h1>Milliardaires : ce que révèlent les registres croisés</h1>
<p class="lead">Une déclaration isolée dit peu. Rapprochée de la fortune estimée, des autres dirigeants et des élus qui échangent le même titre, elle se lit autrement. Relevé du ${esc(fmtDate(nowIso))}.</p>
<div class="kpis"><div><b>${s(fortunes.length, 'fortune')}</b><span>avec au moins une donnée croisée</span></div><div><b>${s(ops.length, 'opération')}</b><span>déclarées par ces fortunes ou avec leurs fonds</span></div><div><b>${s(dons.length, 'don')}</b><span>ou transmissions chiffrés par rapprochement</span></div></div>
${ventes.length ? `<h2 class="h2">Combien ont-ils vendu, rapporté à leur fortune ?</h2><p class="muted small">Cessions personnelles déclarées dans notre collecte. Les ventes de fonds déclarées conjointement sont écartées.</p>
<div class="tbl"><table><thead><tr><th>Fortune</th><th class="num">Cessions déclarées</th><th class="num">Fortune Forbes au 1er mars 2026</th><th class="num">Part</th><th>Dernière cession</th></tr></thead><tbody>${ventes.map(f => `<tr><td data-l="Fortune">${nomF(f)}</td><td data-l="Cessions" class="num">${esc(grand(f.cessions.valeur))}</td><td data-l="Forbes" class="num">${esc(mdFR.format(f.b.netWorthUsdBn))} Md$</td><td data-l="Part" class="num">${esc(pctFR.format(f.cessions.part))}</td><td data-l="Dernière">${esc(fmtDate(f.derniereVente.date))}</td></tr>`).join('')}</tbody></table></div>` : ''}
${achats.length ? `<h2 class="h2">France : ce que les familles ont acheté</h2><p class="muted small">Acquisitions payées, déclarées à l’AMF par la famille ou ses sociétés sur un an environ.</p>
<div class="tbl"><table><thead><tr><th>Fortune</th><th>Société</th><th class="num">Montant</th><th class="num">Titres</th><th>Période</th><th>Déclarants</th></tr></thead><tbody>${achats.map(({ f, a }) => `<tr><td data-l="Fortune">${nomF(f)}</td><td data-l="Société">${lienSociete(a.societe)}</td><td data-l="Montant" class="num">${esc(grand(a.valeur, 'EUR'))}</td><td data-l="Titres" class="num">${intFR.format(a.titres)}</td><td data-l="Période">${a.debut === a.fin ? '' : `${esc(fmtDate(a.debut))} au `}${esc(fmtDate(a.fin))}</td><td data-l="Déclarants">${esc(a.declarants.join(', '))}${a.couverture ? '<br><small>avec couverture par options</small>' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
${dons.length ? `<h2 class="h2">Ce que valent les titres donnés ou transmis</h2><p class="muted small">Le formulaire indique un nombre de titres, sans prix. La valeur ci-dessous est notre calcul.</p>${tableOperations(dons, { fortune: true })}` : ''}
${parGroupe.length ? `<h2 class="h2">Autour d’eux : dirigeants et élus sur le même titre</h2><p class="muted small">Dirigeants : 90 jours, hors la fortune citée. Élus américains : opérations des douze derniers mois. Avis de vente : 30 jours.</p>
<div class="tbl"><table><thead><tr><th>Société</th><th>Fortune liée</th><th class="num">Dirigeants vendeurs</th><th class="num">Dirigeants acheteurs</th><th class="num">Avis de vente</th><th class="num">Élus acheteurs</th><th class="num">Élus vendeurs</th></tr></thead><tbody>${parGroupe.map(l => { const g = l.map(x => x.g).reduce((a, b) => (b.vendeurs.length < a.vendeurs.length ? b : a)); return `<tr><td data-l="Société"><a href="/societe/${encodeURIComponent(g.slug)}/">${esc(g.nom)}</a></td><td data-l="Fortune">${l.map(x => nomF(x.f)).join(', ')}</td><td data-l="Vendeurs" class="num">${g.vendeurs.length}${sommes(g.vendeurs) ? `<br><small>${esc(sommes(g.vendeurs))}</small>` : ''}</td><td data-l="Acheteurs" class="num">${g.acheteurs.length}</td><td data-l="Avis" class="num">${g.avis.n}</td><td data-l="Élus acheteurs" class="num">${g.elus.achat}</td><td data-l="Élus vendeurs" class="num">${g.elus.vente}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
${ops.length ? `<h2 class="h2">Toutes les opérations rapprochées</h2><p><a href="/fortunes-croisees/operations.csv" download>Télécharger les opérations (CSV)</a></p>${tableOperations(ops.slice(0, 60), { fortune: true })}` : '<p>Aucune opération rapprochée dans la collecte disponible.</p>'}
<h2 class="h2">Méthode</h2><ul class="small">
<li>Valeur indicative : nombre de titres multiplié par le prix moyen qu’un déclarant a inscrit pour la même société et la même catégorie de titres, à ${ECART_PRIX} jours au plus. Sans prix proche, nous ne donnons pas de valeur.</li>
<li>Part de la fortune : les cessions sont récentes, l’estimation Forbes date du 1er mars 2026. Le rapport donne un ordre de grandeur.</li>
<li>Principale ligne chiffrable : titres restants après la dernière opération des 90 derniers jours, sur une seule ligne de détention, affichée si elle atteint 5 % de la fortune estimée. D’autres lignes peuvent exister, et une détention indirecte peut inclure des titres dont la personne n’est pas l’unique bénéficiaire.</li>
<li>Conversions et exercices d’options sans prix ne sont pas affichés. Une vente sous plan 10b5-1 a été programmée à l’avance.</li>
<li>Élus : nombre de personnes distinctes, à partir des rapports lus, pour elles-mêmes ou un proche. Les dates incohérentes sont écartées.</li>
<li>Une proximité de dates ne prouve ni concertation ni information privilégiée. La couverture est partielle. <a href="/milliardaires/">Déclarations des milliardaires</a> · <a href="/relations-fortunes/">Relations documentées</a> · <a href="/methode/">Méthode générale</a> · <a href="/corrections/">Corrections</a></li></ul>`;
  return layout({ root: '../', canonicalPath: 'fortunes-croisees/', title: 'Milliardaires : ventes, dons et dirigeants, les registres croisés', description: 'Cessions rapportées à la fortune, dons d’actions chiffrés, dirigeants et élus américains actifs sur le même titre : les déclarations officielles rapprochées.', noindex: !fortunes.length, body, kicker: 'Actualités financières : les milliardaires' });
}

const cell = v => { const t = String(v ?? ''); const x = /^[=+\-@]/.test(t) ? "'" + t : t; return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
export const csv = ({ fortunes }) => ['fortune,date_operation,date_depot,societe,nature,titres,valeur_declaree,devise,valeur_indicative_usd,date_prix_reference,depot_conjoint,source',
  ...fortunes.flatMap(f => f.operations.map(d => [f.b.display, d.date, d.row.filingDate, d.row.issuer?.name, d.row.codeLabel || d.row.code, d.shares, d.value > 0 ? d.value : '', currencyOf(d.row) || '', d.indicatif ? Math.round(d.indicatif.valeur) : '', d.indicatif?.date, d.conjointe ? 'oui' : 'non', officialURL(d.row.url)].map(cell).join(',')))].join('\n') + '\n';

export function addCroisements(files, ctx) {
  const data = croiser(ctx);
  files['fortunes-croisees/index.html'] = synthese(data);
  if (!data.fortunes.length) return { fortunes: 0 };
  files['fortunes-croisees/operations.csv'] = csv(data);
  for (const f of data.fortunes) files[`croisements/${f.b.slug}.txt`] = fragment(f, ctx.nowIso);
  const lien = '<p><a href="/fortunes-croisees/">Milliardaires : ventes, dons et dirigeants, les registres croisés</a></p>';
  if (files['milliardaires/index.html']) files['milliardaires/index.html'] = files['milliardaires/index.html'].replace('<h2 class="h2">', () => lien + '\n<h2 class="h2">');
  for (const p of ['analyses/index.html', 'relations-fortunes/index.html', 'elus/index.html']) if (files[p]) files[p] = files[p].replace('</main>', () => lien + '</main>');
  for (const p of ['llms.txt', 'llms-full.txt']) if (files[p]) files[p] += '\n- [Milliardaires : registres croisés](https://actualites.fr/fortunes-croisees/)\n';
  return { fortunes: data.fortunes.length };
}
