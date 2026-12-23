// Page « Mes sociétés ». Lignes fictives (sociétés « Exemple »), pour la logique seulement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPages } from '../lib/pages.mjs';
import { buildSite } from '../lib/site.mjs';
import { MAX_SOCIETES, offreHtml, suiviDonnees, suiviPage } from '../lib/suivi.mjs';

const nowIso = '2026-12-23T10:00:00Z';
const ligne = (id, x = {}) => ({ id, accession: id, source: 'sec', date: '2026-12-10', filingDate: '2026-12-12', issuer: { name: 'Exemple Un', cik: '0000000200', ticker: 'EXU' }, owners: [{ name: 'Personne Exemple', cik: '0000000123', roles: ['Directeur'] }], code: 'P', codeLabel: 'Achat', direction: 'achat', shares: 1, value: 20, price: 20, url: 'https://www.sec.gov/Archives/' + id, ...x });
const rows = [
  ligne('a'), ligne('b', { date: '2026-12-11' }),
  ligne('c', { direction: 'vente', code: 'S', codeLabel: 'Vente', date: '2026-01-05', filingDate: '2026-01-06' }),
  ligne('d', { date: null }),
  ligne('e', { issuer: { name: '</script><b>Exemple Deux', cik: '0000000300' }, date: '2026-02-01', filingDate: '2026-02-02' }),
];
const pages = buildPages({ rows, portfolio: { companies: [] }, billionaires: {}, nowIso });
const donnees = suiviDonnees(pages.dir, nowIso);
const un = donnees.societes.find(c => c.n === 'Exemple Un');
const deux = donnees.societes.find(c => c.n !== 'Exemple Un');

test('Suivi : totaux sur 90 jours identiques à ceux de la fiche, date absente dite telle quelle', () => {
  assert.equal(un.na, 3); assert.equal(un.nv, 0);
  const fiche = pages.files[`societe/${un.s}/index.html`];
  const kpis = [...fiche.matchAll(/<div><b>([^<]*)<\/b><span>sur 90 jours/g)].map(m => m[1]);
  assert.deepEqual(kpis, [un.v, un.a]);
  assert.ok(un.o.some(o => o.d.startsWith('déclarée le ')));
  assert.ok(un.o.every(o => o.u.startsWith('https://www.sec.gov/')));
  assert.equal(deux.o.length, 0); assert.match(deux.d, /févr\. 2026/);
});

test('Suivi : résultat sans e-mail, textes échappés, élus absents, indexable seulement avec des données', () => {
  const html = suiviPage(donnees);
  assert.doesNotMatch(html, /type="email"|<\/script><b>Exemple/);
  assert.doesNotMatch(html.match(/<main[^]*<\/main>/)[0], /élu/i);
  assert.match(html, /data-suite="moi"[^]*href="\/#lettre"/);
  assert.doesNotMatch(html, /name="robots" content="noindex/);
  assert.match(suiviPage({ ...donnees, societes: [] }), /name="robots" content="noindex/);
  assert.match(readFileSync(new URL('../site/assets/suivi.js', import.meta.url), 'utf8'), new RegExp(`const MAX = ${MAX_SOCIETES};`));
});

test('Suivi : offre absente tant qu’elle est éteinte ou incomplète, marquée « Publicité » sinon', () => {
  const offre = { active: true, annonceur: 'Exemple', texte: 'Texte <b>', url: 'https://example.com/x' };
  assert.equal(offreHtml(JSON.parse(readFileSync(new URL('../config/offre-suivi.json', import.meta.url), 'utf8'))), '');
  for (const x of [null, { ...offre, active: false }, { ...offre, active: 'true' }, { ...offre, annonceur: '' }, { ...offre, url: 'javascript:alert(1)' }]) assert.equal(offreHtml(x), '');
  assert.doesNotMatch(suiviPage(donnees), /Publicité|sponsored/);
  const html = offreHtml(offre);
  assert.match(html, /Publicité · Exemple/); assert.match(html, /rel="sponsored nofollow noopener"/); assert.match(html, /Texte &lt;b&gt;/);
  assert.equal((suiviPage(donnees, { offre }).match(/rel="sponsored/g) || []).length, 1);
});

test('Suivi : page produite par l’assemblage du site, reliée depuis les fiches et le pied de page', () => {
  const { files } = buildSite({ state: { insiders: Object.fromEntries(rows.map(r => [r.id, r])) }, portfolio: { companies: [] }, nowIso });
  assert.equal(JSON.parse(files['mes-societes/donnees.json']).societes.length, 2);
  assert.match(files['sitemap-site.xml'], /https:\/\/actualites\.fr\/mes-societes\//);
  assert.match(files[`societe/${un.s}/index.html`], new RegExp(`mes-societes/#s=${un.s}"`));
  assert.ok(JSON.parse(readFileSync(new URL('../site/_routes.json', import.meta.url), 'utf8')).exclude.includes('/assets/suivi.js'), 'script servi par Pages, pas par l’ancien site');
  assert.match(files['lettre/index.html'], /href="\.\.\/mes-societes\/"/);
});
