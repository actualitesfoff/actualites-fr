import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accueilStatique, remplir } from '../lib/accueil-statique.mjs';
import { elusHome } from '../lib/elus.mjs';

// Données fictives réservées aux tests de logique.
const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const at = '2026-12-23T23:48:36.170Z';
const op = (o = {}) => ({ source: 'sec', issuer: { name: 'Exemple <b> & Co', cik: '1' }, owners: [{ name: 'Personne Test', roles: ['Administrateur'] }], direction: 'vente', value: 1234567, currency: 'USD', date: '2026-12-22', filingDate: '2026-12-23', url: 'https://www.sec.gov/Archives/x', ...o });
const fr = o => op({ source: 'amf', currency: 'EUR', issuer: { name: 'Société Test', isin: 'FR1' }, url: 'https://bdif.amf-france.org/x', ...o });
const d = { generatedAt: at, fenetreJours: 7, ventes: [op(), op({ url: 'javascript:alert(1)' })], achats: [op({ direction: 'achat' })], couverture: { documentsLus: 10894 },
  france: { ventes: [fr()], achats: [], declarationsLues: 302, tardives: Array(20).fill({}), remises: [{}] } };
const journal = { generatedAt: at, passage: { at, nouvellesOperations: 1 }, entrees: [{ at, publie: '2026-12-23', source: 'SEC', societe: 'Exemple', declarant: 'Personne', type: 'vente', texte: 'Cession', montant: 1e6, devise: 'USD', url: 'https://www.sec.gov/x' }] };

test('Accueil statique : données du relevé, texte échappé, liens officiels seulement', () => {
  const h = accueilStatique(html, { dirigeants: d, journal, pages: { societes: { 'us:1': 'exemple-co' } } });
  for (const id of ['st-sec', 'today-source', 'us-ventes', 'journal', 'ticker', 'preuve']) assert.equal(h.split(`id="${id}"`).length, 2, id);
  assert.match(h, /id="st-sec">10\s894</);
  assert.match(h, /id="st-tard">20\+</);
  assert.match(h, /Relevé publié le 24 déc\. 2026/);
  assert.match(h, /24 déc\. 0 h 48/); // date et heure de Paris, pas UTC
  assert.ok(h.includes('<a href="societe/exemple-co/">Exemple &lt;b&gt; &amp; Co</a>'));
  assert.ok(h.includes('Aucun achat déclaré sur la période.'));
  assert.ok(!h.includes('javascript:') && !h.includes('Exemple <b>'));
  const visible = h.replace(/<!--[\s\S]*?-->/g, '');
  assert.ok(!visible.includes('Tower Semiconductor') && !h.includes('Relevé publié le 9 déc.'));
});
test('Accueil statique : première intention de vente non exécutée, en deuxième position', () => {
  const avis = { issuer: { name: 'Avis Test' }, seller: { name: 'Vendeur', roles: ['Dirigeant'] }, value: 2e6, plan: true, executed: null, url: 'https://www.sec.gov/avis' };
  const h = accueilStatique(html, { dirigeants: { ...d, intentions: [{ ...avis, issuer: { name: 'Déjà vendu' }, executed: { date: '2026-12-23' } }, avis] } });
  const pills = [...h.slice(h.indexOf('id="today-list"'), h.indexOf('id="scan"')).matchAll(/class="pill (p-[a-z]+)"/g)].map(m => m[1]);
  assert.equal(pills[1], 'p-intention');
  assert.equal(pills.filter(p => p === 'p-intention').length, 1);
  assert.ok(h.includes('Avis Test') && !h.includes('Déjà vendu'));
});
test('Accueil statique : sans donnée, page inchangée ; élément absent signalé', () => {
  assert.equal(accueilStatique(html, {}), html);
  assert.equal(remplir('<div id="a"><div>x</div>y</div><p>z</p>', 'a', 'n'), '<div id="a">n</div><p>z</p>');
  assert.throws(() => remplir('<p></p>', 'absent', ''), /introuvable/);
});
test('Élus à la une : une opération datée après son dépôt est écartée', () => {
  const r = { direction: 'achat', filingDate: '2026-12-22', asset: 'Titre', member: { name: 'Test' } };
  const h = elusHome({ recent: [{ ...r, date: '2028-02-23' }, { ...r, date: '2026-12-01' }], titres: [] });
  assert.deepEqual(h.achatsRecents.map(o => o.date), ['2026-12-01']);
});
