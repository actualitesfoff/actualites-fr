// Page de recherche : formulaire, couverture, exemples tirés des données, échappement, renvoi vers l'index Pagefind.
// L'indexation elle-même (npx pagefind) tourne dans le workflow du site, pas dans ces tests hors ligne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { exemples, recherchePage } from '../lib/recherche.mjs';
import { navLinks } from '../lib/gabarit.mjs';

// Annuaire fictif, pour tester la logique de choix des exemples uniquement.
const societe = (name, country, n, milliardaire = false) => ({ name, country, rows: Array(n).fill({}), billionaires: milliardaire ? [{ name: 'x' }] : [] });
const dir = { companies: new Map([
  ['a', societe('Grande US', 'US', 50)],
  ['b', societe('Fiche US', 'US', 2, true)],
  ['c', societe('Petite US', 'US', 1)],
  ['d', societe('Active FR', 'FR', 30)],
  ['e', societe('Calme FR', 'FR', 3)],
  ['f', societe('Rare FR', 'FR', 1)],
]) };

test('Recherche : exemples tirés des données, deux américains puis deux français', () => {
  assert.deepEqual(exemples(dir), ['Fiche US', 'Grande US', 'Active FR', 'Calme FR']);
  assert.deepEqual(exemples(null), []);
});

test('Recherche : page complète, couverture, échappement, index Pagefind, lien dans la navigation', () => {
  const html = recherchePage({ societes: 954, declarants: 1593, exemples: ['Tesla', '<b>X</b> & Co'] });
  assert.match(html, /<h1>Rechercher une société ou un dirigeant<\/h1>/);
  assert.match(html, /954 sociétés et 1\s593 déclarants/);
  assert.match(html, /<form class="recherche" role="search" action="\.\/" method="get">/);
  assert.match(html, /name="q" type="search"/);
  assert.match(html, /placeholder="Exemple : Tesla"/);
  assert.match(html, /href="\?q=Tesla">Tesla<\/a>/);
  assert.ok(!html.includes('<b>X</b>'), 'exemple échappé');
  assert.match(html, /&lt;b&gt;X&lt;\/b&gt; &amp; Co/);
  assert.match(html, /new URL\('\.\.\/pagefind\/pagefind\.js', location\.href\)/);
  assert.match(html, /index absent/);
  assert.match(html, /le texte saisi n’est pas transmis au site/);
  assert.ok(!html.includes('—'), 'tiret cadratin interdit');
  const vide = recherchePage({});
  assert.match(vide, /Aucune donnée de collecte dans cette version du site/);
  assert.match(vide, /placeholder="Nom, symbole ou ISIN"/);
  assert.match(navLinks('../'), /<a href="\.\.\/recherche\/">Rechercher<\/a>/);
});
