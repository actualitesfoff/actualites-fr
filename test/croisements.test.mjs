// Registres croisés : données fictives, uniquement pour tester la logique de calcul et d'insertion.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDirectory } from '../lib/pages.mjs';
import { loadLinks, milliardairesData } from '../lib/milliardaires.mjs';
import { addCroisements, croiser, csv, prixDeclares, prixProche } from '../lib/croisements.mjs';
import worker, { inserer } from '../site/_worker.js';

const nowIso = '2026-12-24T03:00:00.000Z';
let n = 0;
const op = x => ({ id: 'x' + ++n, source: 'sec', accession: 'a' + n, form: '4', table: 'action', index: 0, filingDate: x.date, security: 'Common Stock, par value $.01 per share',
  url: 'https://www.sec.gov/Archives/edgar/data/1/a.xml', issuer: { cik: '0000000001', name: 'Fictive Corp', ticker: 'FIC' }, owners: [{ cik: '0000000009', name: 'Fortune Fictive', roles: [] }],
  codeLabel: x.code, direction: { S: 'vente', P: 'achat' }[x.code] || 'autre', acquiredDisposed: 'D', value: x.price ? x.shares * x.price : null, price: null, ownership: 'directe', ownershipNature: null, plan10b5_1: null, notes: [], sharesAfter: null, ...x });
const cadre = { cik: '0000000008', name: 'Cadre Fictif', roles: ['Dirigeant : CFO'] };
const forbes = [{ name: 'Fortune Fictive', display: 'Fortune Fictive', rank: 1, netWorthUsdBn: 1, slug: 'fortune-fictive', url: 'https://actualites.fr/milliardaires/fortune-fictive/', groupes: [] }];
const config = { verifieLe: '2026-12-09', sec: { 'Fortune Fictive': [{ cik: '0000000009' }] }, amf: {}, groupes: [{ nom: 'Fictive', cik: '0000000001', milliardaires: ['Fortune Fictive'] }] };
const contexte = (rows, state = {}) => {
  const dir = buildDirectory(rows, {});
  const links = loadLinks(config);
  return { dir, links, state, nowIso, md: milliardairesData(rows, { forbes, links, portfolio: { companies: [] }, dir, nowIso }) };
};

test('Prix proche : même société, même catégorie, cinq jours au plus, moyenne pondérée du jour', () => {
  const index = prixDeclares([op({ code: 'S', date: '2026-12-10', shares: 1, price: 10, security: 'Common Stock' }), op({ code: 'S', date: '2026-12-10', shares: 3, price: 20 }), op({ code: 'S', date: '2026-12-10', shares: 1, price: 99, security: 'Class B' })]);
  const don = op({ code: 'G', date: '2026-12-12', shares: 5 });
  assert.equal(prixProche(index, don, '2026-12-12').prix, 17.5);
  assert.equal(prixProche(index, don, '2026-12-16'), null);
  assert.equal(prixProche(index, { ...don, security: 'Class A' }, '2026-12-12'), null);
});

test('Croisement : don chiffré, part de la fortune, autres vendeurs, élus distincts, dépôt conjoint à part', () => {
  const rows = [op({ code: 'S', date: '2026-12-10', shares: 100000, price: 100, sharesAfter: 900000 }), op({ code: 'G', date: '2026-12-12', shares: 1000 }),
    op({ code: 'S', date: '2026-12-01', shares: 10, price: 100, owners: [cadre] }),
    op({ code: 'S', date: '2026-12-02', shares: 1000000, price: 100, owners: [{ cik: '0000000007', name: 'Fonds Fictif LP', roles: [] }, { cik: '0000000009', name: 'Fortune Fictive', roles: [] }] })];
  const elu = (name, direction, date) => ({ ticker: 'FIC', member: { name }, direction, date, filingDate: '2026-12-20' });
  const congres = { a: elu('Élu A', 'achat', '2026-11-01'), b: elu('Élu A', 'achat', '2026-11-02'), c: elu('Élu B', 'vente', '2026-11-02'), d: elu('Élu C', 'achat', '2028-02-01'), e: elu('Élu D', 'achat', '2023-02-01') };
  const ctx = contexte(rows, { congres });
  const [f] = croiser(ctx).fortunes;
  assert.equal(f.cessions.valeur, 10_000_000);
  assert.equal(f.cessions.part, 0.01);
  assert.equal(f.fonds.valeur, 100_000_000, 'la vente du fonds n’est pas une cession personnelle');
  assert.equal(f.dons.valeur, 100_000);
  assert.equal(f.restant.valeur, 90_000_000);
  assert.deepEqual(f.groupes[0].vendeurs.map(v => v.nom), ['Cadre Fictif']);
  assert.equal(f.groupes[0].autour, 1);
  assert.deepEqual([f.groupes[0].elus.achat, f.groupes[0].elus.vente], [1, 1]);
  const files = { 'milliardaires/index.html': '<main><h2 class="h2">x</h2></main>' };
  addCroisements(files, ctx);
  assert.match(files['croisements/fortune-fictive.txt'], /^<section class="bio-section croisement"/);
  assert.match(files['milliardaires/index.html'], /fortunes-croisees/);
  for (const c of Object.values(files)) assert.doesNotMatch(c, /—|undefined|NaN/);
  assert.doesNotMatch(files['fortunes-croisees/operations.csv'], /Élu/, 'aucune donnée d’élu dans le CSV');
  assert.equal(csv({ fortunes: [] }).split('\n').length, 2);
});

test('Croisement : sans donnée, aucune fiche enrichie et synthèse non indexée', () => {
  const files = {};
  assert.equal(addCroisements(files, contexte([])).fortunes, 0);
  assert.deepEqual(Object.keys(files), ['fortunes-croisees/index.html']);
  assert.match(files['fortunes-croisees/index.html'], /noindex/);
});

test('Worker : fragment inséré dans la fiche, montants en $ intacts, fiche inchangée sans fragment ou sans repère', async () => {
  const bloc = '<section class="bio-section croisement" id="registres">12 $& 3 $1</section>';
  const html = '<head></head><a href="#parcours">Biographie</a><section class="bio-section" id="actualite"></section>';
  assert.ok(inserer(html, bloc).includes(bloc + '<section class="bio-section" id="actualite">'));
  assert.equal(inserer('<p>autre</p>', bloc), '<p>autre</p>');
  const env = { ASSETS: { fetch: async q => (new URL(q.url).pathname === '/croisements/avec.txt' ? new Response(bloc) : new Response('non', { status: 404 })) } };
  const recuperer = async () => new Response(html, { headers: { 'content-type': 'text/html' } });
  const servir = p => worker.fetch(new Request('https://actualites.fr/milliardaires/' + p + '/'), env, null, recuperer, { entete: 'e', pied: 'p' });
  const lire = async p => (await servir(p)).text();
  assert.match((await servir('avec')).headers.get('cache-control'), /s-maxage=3600/);
  assert.equal((await servir('sans')).headers.get('cache-control'), null);
  assert.ok((await lire('avec')).includes(bloc));
  assert.doesNotMatch(await lire('sans'), /croisement/);
});
