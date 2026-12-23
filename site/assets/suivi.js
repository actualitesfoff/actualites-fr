// Page « Mes sociétés » (lib/suivi.mjs) : recherche, liste choisie, bilan. Tout se passe dans le navigateur.
const MAX = 10;
const CLE = 'actualites-mes-societes';
const $ = id => document.getElementById(id);
const champ = $('societe');
const etat = $('etat');
const propositions = $('propositions');
const cartes = $('cartes');
const normal = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Les textes viennent de déclarations : posés par textContent, jamais interprétés comme du HTML.
function el(nom, attributs = {}, ...enfants) {
  const n = document.createElement(nom);
  for (const [k, v] of Object.entries(attributs)) if (v !== null) n.setAttribute(k, v);
  n.append(...enfants.filter(e => e !== null));
  return n;
}

let donnees = null;
let choix = [];

function memoire() { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } }
function garder(liste) {
  try { if (liste) localStorage.setItem(CLE, JSON.stringify(liste)); else localStorage.removeItem(CLE); return true; } catch { return false; }
}

function trouver(q) {
  const n = normal(q);
  if (n.length < 2) return [];
  const rang = c => {
    if (c.i.some(i => normal(i) === n)) return 0;
    const nom = normal(c.n);
    if (nom.startsWith(n)) return 1;
    if (nom.split(/[^a-z0-9]+/).some(m => m.startsWith(n))) return 2;
    return nom.includes(n) ? 3 : 9;
  };
  return donnees.societes.map(c => [rang(c), c]).filter(([r, c]) => r < 9 && !choix.includes(c.s))
    .sort((a, b) => a[0] - b[0] || a[1].n.length - b[1].n.length).slice(0, 6).map(([, c]) => c);
}

function proposer() {
  if (!donnees) return;
  const q = champ.value;
  const liste = trouver(q);
  propositions.replaceChildren(...liste.map(c => {
    const b = el('button', { type: 'button' }, el('b', {}, c.n), ' ', el('span', { class: 'small muted' }, c.p === 'FR' ? 'Paris' : 'Wall Street'));
    b.addEventListener('click', () => { ajouter(c.s); champ.focus({ preventScroll: true }); });
    return el('li', {}, b);
  }));
  etat.textContent = normal(q).length >= 2 && !liste.length
    ? 'Aucune société trouvée. Soit son nom s’écrit autrement, soit aucune déclaration de ses dirigeants n’a encore été lue.' : '';
}

function ajouter(slug) {
  if (!donnees.societes.some(c => c.s === slug) || choix.includes(slug)) return;
  if (choix.length >= MAX) { etat.textContent = `Votre liste contient déjà ${MAX} sociétés. Retirez-en une pour en ajouter une autre.`; return; }
  choix.push(slug);
  champ.value = '';
  propositions.replaceChildren();
  afficher();
  etat.textContent = 'Société ajoutée au bilan ci-dessous.';
}

function operation(o) {
  return el('li', {},
    el('span', { class: 'pill ' + (o.k === 'vente' ? 'p-vente' : 'p-achat') }, o.k === 'vente' ? 'Vente' : 'Achat'),
    el('b', {}, o.m), ` · ${o.q} · ${o.d} · `, el('a', { href: o.u, rel: 'nofollow noopener' }, 'Document ' + o.r),
    o.f ? el('span', { class: 'small muted suivi-note' }, o.f) : null);
}

function carte(c) {
  const retirer = el('button', { type: 'button', class: 'suivi-lien', 'aria-label': 'Retirer ' + c.n }, 'Retirer');
  retirer.addEventListener('click', () => { choix = choix.filter(s => s !== c.s); afficher(); etat.textContent = c.n + ' retirée de la liste.'; champ.focus({ preventScroll: true }); });
  const vide = c.d ? `Aucun achat ni vente déclaré depuis ${donnees.jours} jours. Dernière opération lue : ${c.d}.`
    : 'Aucun achat ni vente dans les déclarations lues.';
  return el('section', { class: 'suivi-carte' },
    el('div', { class: 'suivi-titre' }, el('h3', {}, el('a', { href: `/societe/${encodeURIComponent(c.s)}/` }, c.n)), retirer),
    c.o.length ? el('p', { class: 'suivi-totaux' }, el('span', { class: c.na ? 'achat' : 'muted' }, c.a), ' · ', el('span', { class: c.nv ? 'vente' : 'muted' }, c.v), el('span', { class: 'small muted' }, ` sur ${donnees.jours} jours`))
      : el('p', { class: 'muted' }, vide),
    c.o.length ? el('ul', {}, ...c.o.map(operation)) : null,
    c.nv + c.na > c.o.length ? el('p', { class: 'small' }, el('a', { href: `/societe/${encodeURIComponent(c.s)}/` }, `Voir les ${c.nv + c.na} opérations`)) : null);
}

function afficher() {
  const par = new Map(donnees.societes.map(c => [c.s, c]));
  cartes.replaceChildren(...choix.map(s => carte(par.get(s))));
  $('bilan').hidden = !choix.length;
  if (Array.isArray(memoire())) garder(choix.length ? choix : null);
  majMemoire();
}

function majMemoire() {
  $('garder').textContent = Array.isArray(memoire()) ? 'Ne plus garder cette liste' : 'Garder cette liste sur cet appareil';
}

$('suivi').addEventListener('submit', e => { e.preventDefault(); if (donnees) { const [c] = trouver(champ.value); if (c) ajouter(c.s); } });
champ.addEventListener('input', proposer);
document.querySelectorAll('#exemples a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (donnees) ajouter(a.dataset.slug); }));
$('garder').addEventListener('click', () => {
  const ok = garder(Array.isArray(memoire()) ? null : choix);
  majMemoire();
  etat.textContent = !ok ? 'Votre navigateur refuse l’enregistrement.' : Array.isArray(memoire()) ? 'Liste gardée sur cet appareil.' : 'Liste oubliée par cet appareil.';
});
$('vider').addEventListener('click', () => { choix = []; garder(null); afficher(); etat.textContent = 'Liste effacée.'; champ.focus(); });
document.querySelectorAll('input[name="usage"]').forEach(r => r.addEventListener('change', () => {
  document.querySelectorAll('[data-suite]').forEach(b => { b.hidden = b.dataset.suite !== r.value; });
}));

try {
  const res = await fetch(new URL('../mes-societes/donnees.json', import.meta.url));
  if (!res.ok) throw new Error(res.status);
  donnees = await res.json();
  const connus = new Set(donnees.societes.map(c => c.s));
  let initial = [];
  try { initial = decodeURIComponent(window.suiviInitial || '').split(','); } catch { /* adresse illisible : ignorée */ }
  const gardees = memoire();
  choix = [...new Set([...(Array.isArray(gardees) ? gardees : []), ...initial])].filter(s => connus.has(s)).slice(0, MAX);
  if (choix.length) afficher();
  proposer();
} catch {
  etat.textContent = 'Les données n’ont pas pu être chargées. Rechargez la page ou passez par l’annuaire des sociétés.';
}
