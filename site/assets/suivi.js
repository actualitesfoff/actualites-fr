// Page « Mes sociétés » (lib/suivi.mjs) : une question par écran, puis le bilan. Tout se passe dans le navigateur.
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
let marche = 'tous';
let ecran = 1;
let usage = 'moi';

// Un écran à la fois ; le bouton « précédent » du téléphone revient à la question d'avant.
function montrer(n, { historique = true, focus = true } = {}) {
  ecran = n;
  document.querySelectorAll('[data-ecran]').forEach(s => { s.hidden = Number(s.dataset.ecran) !== n; });
  $('progression').textContent = n < 4 ? `Question ${n} sur 3` : 'Votre réponse';
  $('retour-ecran').hidden = n === 1;
  etat.textContent = '';
  // Les réponses suivent l'historique de l'onglet : elles sont là quand on revient d'une autre page.
  if (historique) history.pushState({ ecran: n, usage, marche, choix }, '');
  if (n === 3) { champ.value = ''; proposer(); }
  if (focus) { document.querySelector(`[data-ecran="${n}"] :is(h1, h2)`).focus({ preventScroll: true }); scrollTo(0, 0); }
}

function memoire() { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } }
function garder(liste) {
  try { if (liste) localStorage.setItem(CLE, JSON.stringify(liste)); else localStorage.removeItem(CLE); return true; } catch { return false; }
}

function suivre(u) {
  usage = u;
  document.querySelectorAll('[data-suite]').forEach(s => { s.hidden = s.dataset.suite !== u; });
}

const duMarche = c => marche === 'tous' || c.p === marche;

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
  return donnees.societes.map(c => [rang(c), c]).filter(([r, c]) => r < 9 && duMarche(c) && !choix.includes(c.s))
    .sort((x, y) => x[0] - y[0] || x[1].n.length - y[1].n.length).slice(0, 5).map(([, c]) => c);
}

function exemples() {
  const { FR, US } = donnees.exemples;
  const slugs = marche === 'tous' ? [...FR.slice(0, 2), ...US.slice(0, 2)] : donnees.exemples[marche];
  return slugs.filter(s => !choix.includes(s)).map(s => donnees.societes.find(c => c.s === s));
}

function proposer() {
  if (!donnees) return;
  const cherche = normal(champ.value).length >= 2;
  const liste = cherche ? trouver(champ.value) : exemples();
  $('titre-choix').textContent = cherche ? 'Touchez la bonne société' : 'Ou choisissez parmi celles-ci';
  $('titre-choix').hidden = !liste.length;
  propositions.replaceChildren(...liste.map(c => {
    const b = el('button', { type: 'button', class: 'gros-bouton' }, el('b', {}, c.n), el('small', {}, c.p === 'FR' ? 'Paris' : 'Wall Street'));
    b.addEventListener('click', () => ajouter(c.s));
    return b;
  }));
  etat.textContent = cherche && !liste.length
    ? 'Aucune société trouvée. Soit son nom s’écrit autrement, soit elle est cotée ailleurs, soit aucune déclaration de ses dirigeants n’a encore été lue.' : '';
}

function ajouter(slug) {
  if (choix.length >= MAX) { etat.textContent = `Votre liste contient déjà ${MAX} sociétés. Revenez en arrière pour en retirer une.`; return; }
  if (choix.includes(slug)) return;
  choix = [...choix, slug];
  afficher();
  montrer(4);
}

function operation(o) {
  return el('li', {},
    el('span', { class: 'pill ' + (o.k === 'vente' ? 'p-vente' : 'p-achat') }, o.k === 'vente' ? 'Vente' : 'Achat'),
    el('b', {}, o.m), ` · ${o.q} · ${o.d} · `, el('a', { href: o.u, rel: 'nofollow noopener' }, 'Document ' + o.r),
    o.f ? el('span', { class: 'small muted suivi-note' }, o.f) : null);
}

function carte(c) {
  const retirer = el('button', { type: 'button', class: 'suivi-lien', 'aria-label': 'Retirer ' + c.n }, 'Retirer');
  retirer.addEventListener('click', () => { choix = choix.filter(s => s !== c.s); afficher(); if (choix.length) etat.textContent = c.n + ' retirée de la liste.'; else montrer(3); });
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
  if (Array.isArray(memoire())) garder(choix.length ? choix : null);
  majMemoire();
}

function majMemoire() {
  $('garder').textContent = Array.isArray(memoire()) ? 'Ne plus garder cette liste' : 'Garder cette liste sur cet appareil';
}

$('suivi').addEventListener('submit', e => { e.preventDefault(); if (donnees) { const [c] = trouver(champ.value); if (c) ajouter(c.s); } });
champ.addEventListener('input', proposer);
document.querySelectorAll('[data-usage]').forEach(b => b.addEventListener('click', () => {
  suivre(b.dataset.usage);
  montrer(2);
}));
document.querySelectorAll('[data-marche]').forEach(b => b.addEventListener('click', () => { marche = b.dataset.marche; montrer(3); }));
$('ajouter').addEventListener('click', () => montrer(3));
$('retour-ecran').addEventListener('click', () => { if (history.state?.ecran) history.back(); else montrer(ecran - 1, { historique: false }); });
addEventListener('popstate', e => {
  const n = e.state?.ecran || 1;
  montrer(n === 4 && !choix.length ? 3 : n, { historique: false });
});
$('garder').addEventListener('click', () => {
  const ok = garder(Array.isArray(memoire()) ? null : choix);
  majMemoire();
  etat.textContent = !ok ? 'Votre navigateur refuse l’enregistrement.' : Array.isArray(memoire()) ? 'Liste gardée sur cet appareil.' : 'Liste oubliée par cet appareil.';
});
$('vider').addEventListener('click', () => { choix = []; garder(null); afficher(); montrer(3); });

try {
  const res = await fetch(new URL('../mes-societes/donnees.json', import.meta.url));
  if (!res.ok) throw new Error(res.status);
  donnees = await res.json();
  const connus = new Set(donnees.societes.map(c => c.s));
  let initial = [];
  try { initial = decodeURIComponent(window.suiviInitial || '').split(','); } catch { /* adresse illisible : ignorée */ }
  const gardees = memoire();
  choix = [...new Set([...(Array.isArray(gardees) ? gardees : []), ...initial])].filter(s => connus.has(s)).slice(0, MAX);
  const avant = history.state;
  if (avant?.ecran && !window.suiviInitial) {
    suivre(avant.usage);
    marche = avant.marche;
    choix = [...new Set([...choix, ...avant.choix])].filter(s => connus.has(s)).slice(0, MAX);
    afficher();
    montrer(avant.ecran === 4 && !choix.length ? 3 : avant.ecran, { historique: false, focus: false });
  } else if (choix.length) { afficher(); montrer(4, { focus: false }); } else if (ecran === 3) proposer();
} catch {
  etat.textContent = 'Les données n’ont pas pu être chargées. Rechargez la page ou passez par l’annuaire des sociétés.';
}
