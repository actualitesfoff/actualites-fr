// Page de recherche : sociétés et dirigeants, par nom, symbole, ISIN ou CIK. L'index est construit au build par
// Pagefind (outil libre, licence MIT, lancé par npx dans le workflow du site) à partir des pages marquées
// data-pagefind-body (lib/pages.mjs). La recherche s'exécute dans le navigateur : le texte saisi n'est pas transmis.
// Sans index (build local sans Pagefind), la page le dit au lieu d'afficher une liste vide.
import { esc } from './render.mjs';
import { layout } from './gabarit.mjs';

const nombre = n => new Intl.NumberFormat('fr-FR').format(n);

// Exemples tirés des données du build, jamais écrits à la main : sociétés reliées à une fiche milliardaire d'abord,
// puis les plus actives, deux américaines et deux françaises.
export function exemples(dir, n = 4) {
  if (!dir) return [];
  const actives = (a, b) => (b.billionaires?.length ? 1 : 0) - (a.billionaires?.length ? 1 : 0) || b.rows.length - a.rows.length;
  const liste = [...dir.companies.values()];
  const us = liste.filter(c => c.country !== 'FR').sort(actives).slice(0, n / 2);
  const fr = liste.filter(c => c.country === 'FR').sort(actives).slice(0, n / 2);
  return [...us, ...fr].map(c => c.name);
}

export function recherchePage({ societes = 0, declarants = 0, exemples: ex = [], root = '../' } = {}) {
  const couverture = societes
    ? `La recherche couvre ${nombre(societes)} sociétés et ${nombre(declarants)} déclarants, mis à jour après chaque collecte.`
    : 'Aucune donnée de collecte dans cette version du site.';
  const suggestions = ex.length
    ? `<p class="small muted" id="exemples">Par exemple : ${ex.map(e => `<a href="?q=${encodeURIComponent(e)}">${esc(e)}</a>`).join(', ')}.</p>` : '';
  const body = `
<h1>Rechercher une société ou un dirigeant</h1>
<p class="lead">Nom, symbole boursier, ISIN ou numéro CIK : retrouvez en un instant qui a acheté ou vendu, et quand. ${esc(couverture)}</p>
<form class="recherche" role="search" action="./" method="get">
  <label for="q">Société, dirigeant, symbole ou ISIN</label>
  <div class="recherche-ligne">
    <input id="q" name="q" type="search" autocomplete="off" spellcheck="false" maxlength="120" placeholder="${esc(ex[0] ? `Exemple : ${ex[0]}` : 'Nom, symbole ou ISIN')}">
    <button type="submit">Rechercher</button>
  </div>
</form>
${suggestions}
<p id="etat" class="small muted" role="status" aria-live="polite"></p>
<ol id="resultats" class="resultats"></ol>
<p class="small muted">La recherche s’exécute dans votre navigateur : le texte saisi n’est pas transmis au site. Elle porte sur les sociétés et les déclarants dont une opération a été relevée par la collecte.</p>
<script type="module">
const champ = document.getElementById('q');
const etat = document.getElementById('etat');
const liste = document.getElementById('resultats');
const MAX = 30;
let moteur = null;
const echapper = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function charger() {
  if (moteur) return moteur;
  try {
    moteur = await import(new URL('${root}pagefind/pagefind.js', location.href).href);
    await moteur.options({ excerptLength: 22 });
    moteur.init();
  } catch {
    moteur = false;
  }
  return moteur;
}
async function chercher(q) {
  q = q.trim();
  history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname);
  if (!q) { liste.replaceChildren(); etat.textContent = ''; return; }
  const pf = await charger();
  if (!pf) { etat.textContent = 'La recherche n’est pas disponible sur cette version du site (index absent).'; return; }
  const r = await pf.debouncedSearch(q, {}, 180);
  if (r === null) return;
  const items = await Promise.all(r.results.slice(0, MAX).map(x => x.data()));
  liste.innerHTML = items.map(d => {
    const type = d.meta.type || '';
    const pays = d.meta.pays ? ' · ' + echapper(d.meta.pays) : '';
    return '<li><a href="' + echapper(d.url) + '"><span class="badge type-' + (type === 'Société' ? 'societe' : 'dirigeant') + '">' + echapper(type) + '</span> <strong>' + echapper(d.meta.title || d.url) + '</strong></a><span class="small muted">' + pays + '</span><p class="small">' + d.excerpt + '</p></li>';
  }).join('');
  const n = r.results.length;
  etat.textContent = n === 0 ? 'Aucun résultat pour « ' + q + ' ». Essayez le nom seul, sans prénom ni forme sociale.'
    : n + ' résultat' + (n > 1 ? 's' : '') + (n > MAX ? ', les ' + MAX + ' plus pertinents affichés' : '') + '.';
}
document.querySelector('form.recherche').addEventListener('submit', e => { e.preventDefault(); chercher(champ.value); });
champ.addEventListener('input', () => chercher(champ.value));
const initial = new URLSearchParams(location.search).get('q');
if (initial) { champ.value = initial; chercher(initial); }
champ.focus();
</script>`;
  return layout({ root, title: 'Rechercher une société ou un dirigeant · Actualites.fr', description: 'Retrouvez les achats et ventes d’actions déclarés par les dirigeants : recherche par société, dirigeant, symbole boursier, ISIN ou CIK.', canonicalPath: 'recherche/', body });
}
