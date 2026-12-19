// Bascule du domaine : nouveau site d'abord, ancien site (fiches milliardaires) en relais pour ce qui manque ici,
// plan du site, indexation. Réponses de l'ancien site imitées (fictives) : seule la logique est testée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker, { ANCIEN } from '../site/_worker.js';
import { page404, sitemaps } from '../lib/site.mjs';

const assets = existants => ({ fetch: async req => {
  const p = new URL(req.url).pathname;
  return existants[p] ? new Response(existants[p], { status: 200 }) : new Response('introuvable', { status: 404 });
} });
const ancien = pages => async (url, init) => {
  const p = url.slice(ANCIEN.length);
  if (p === '/milliardaires/vieux/') return new Response('', { status: 301, headers: { location: ANCIEN + '/milliardaires/nouveau/', 'set-cookie': 'x=1' } });
  return pages[p] ? new Response(init.method === 'HEAD' ? null : pages[p], { status: 200, headers: { 'content-type': 'text/html' } }) : new Response('non', { status: 404 });
};
const req = (p, method = 'GET') => new Request('https://actualites.fr' + p, { method });

test('Bascule : le nouveau site d’abord, l’ancien pour ce qui manque, 404 sinon', async () => {
  const env = { ASSETS: assets({ '/milliardaires/': 'nouvelle page' }) };
  const rec = ancien({ '/milliardaires/elon-musk/': 'fiche', '/sitemap.xml': '<urlset/>' });
  assert.equal(await (await worker.fetch(req('/milliardaires/'), env, null, rec)).text(), 'nouvelle page');
  const fiche = await worker.fetch(req('/milliardaires/elon-musk/'), env, null, rec);
  assert.equal(fiche.status, 200);
  assert.equal(await fiche.text(), 'fiche');
  const absente = await worker.fetch(req('/milliardaires/inconnu/'), env, null, rec);
  assert.equal(absente.status, 404);
  assert.equal(await absente.text(), 'introuvable', 'notre page 404, pas celle de l’ancien site');
  const redir = await worker.fetch(req('/milliardaires/vieux/'), env, null, rec);
  assert.equal(redir.status, 301);
  assert.equal(redir.headers.get('location'), 'https://actualites.fr/milliardaires/nouveau/', 'redirection ramenée sur actualites.fr');
  assert.equal(redir.headers.get('set-cookie'), null);
  assert.equal(await (await worker.fetch(req('/sitemap-milliardaires.xml'), env, null, rec)).text(), '<urlset/>');
  assert.equal((await worker.fetch(req('/milliardaires/elon-musk/', 'POST'), env, null, rec)).status, 405);
  const tete = await worker.fetch(req('/milliardaires/elon-musk/', 'HEAD'), env, null, rec);
  assert.equal(tete.status, 200);
  const panne = await worker.fetch(req('/sitemap-milliardaires.xml'), env, null, async () => { throw new Error('réseau'); });
  assert.equal(panne.status, 502);
});

test('Bascule : routes limitées à l’ancien site, nos pages exclues, indexation seulement sur actualites.fr', () => {
  const routes = JSON.parse(readFileSync(new URL('../site/_routes.json', import.meta.url), 'utf8'));
  assert.equal(routes.version, 1);
  assert.ok(routes.include.length + routes.exclude.length <= 100);
  assert.ok(routes.include.includes('/milliardaires/*'));
  for (const p of ['/milliardaires/', '/milliardaires/index.json', '/assets/pages.css', '/assets/fonts/*']) assert.ok(routes.exclude.includes(p), p);
  for (const p of ['/', '/recherche/*', '/societe/*', '/contact/*', '/intelligence/*']) assert.ok(!routes.include.includes(p), p);
  assert.match(readFileSync(new URL('../site/robots.txt', import.meta.url), 'utf8'), /Allow: \/\n\nSitemap: https:\/\/actualites\.fr\/sitemap\.xml/);
  assert.match(readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8'), /https:\/\/:project\.pages\.dev\/\*\\n  X-Robots-Tag: noindex/);
});

test('Bascule : page 404 à liens absolus, plan du site en deux parties', () => {
  const p = page404();
  assert.match(p, /<h1>Page introuvable<\/h1>/);
  assert.match(p, /href="\/assets\/pages\.css"/);
  assert.match(p, /href="\/recherche\/"/);
  assert.match(p, /<meta name="robots" content="noindex, follow">/);
  const s = sitemaps(['societe/tesla/index.html', 'lettre/2026-12-11/lettre.md', '404.html', 'elus/index.html'], '2026-12-13T08:00:00Z');
  assert.match(s['sitemap.xml'], /<loc>https:\/\/actualites\.fr\/sitemap-site\.xml<\/loc>[\s\S]*<loc>https:\/\/actualites\.fr\/sitemap-milliardaires\.xml<\/loc>/);
  const locs = [...s['sitemap-site.xml'].matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locs, ['https://actualites.fr/', 'https://actualites.fr/elus/', 'https://actualites.fr/radar/', 'https://actualites.fr/societe/tesla/']);
  // La date de compilation ne prouve pas une modification réelle des pages.
  assert.doesNotMatch(s['sitemap-site.xml'], /<lastmod>/);
});

test('Bascule : pages de l’ancien site habillées aux couleurs du nouveau', async () => {
  const { habiller } = await import('../site/_worker.js');
  const { entete, footer } = await import('../lib/gabarit.mjs');
  const g = { entete: entete('/'), pied: footer('/') };
  const vieux = '<html><head><link rel="stylesheet" href="/assets/site.css"></head><body><header class="top"><a>Fortunes</a></header><main>fiche</main><footer class="band">ancien pied</footer></body></html>';
  const neuf = habiller(vieux, g);
  assert.match(neuf, /<link rel="stylesheet" href="\/assets\/site\.css"><link rel="stylesheet" href="\/assets\/fiches\.css">/);
  assert.match(neuf, /<header class="pg-head">[\s\S]*href="\/recherche\/">Rechercher<\/a>/);
  assert.match(neuf, /<footer class="pied">[\s\S]*href="\/mentions-legales\/"/);
  assert.ok(!neuf.includes('class="top"') && !neuf.includes('ancien pied'));
  assert.match(neuf, /<main>fiche<\/main>/);
  assert.equal(habiller(vieux, { entete: '', pied: '' }), vieux, 'sans gabarit, page intacte');
  assert.equal(habiller('<p>sans repères</p>', g), '<p>sans repères</p>');
  const env = { ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
  const rec = async (url) => url.endsWith('.css') ? new Response('body{}', { headers: { 'content-type': 'text/css' } }) : new Response(vieux, { headers: { 'content-type': 'text/html; charset=utf-8', 'content-length': '999' } });
  const worker = (await import('../site/_worker.js')).default;
  const html = await worker.fetch(new Request('https://actualites.fr/milliardaires/x/'), env, null, rec, g);
  assert.equal(html.headers.get('content-length'), null);
  assert.match(await html.text(), /class="pg-head"/);
  assert.equal(await (await worker.fetch(new Request('https://actualites.fr/assets/site.css'), env, null, rec, g)).text(), 'body{}');
  assert.match(readFileSync(new URL('../site/assets/fiches.css', import.meta.url), 'utf8'), /--wine:var\(--vert\)[\s\S]*\.pg-head nav a\{/);
});

test('Bascule : avis des fiches relayés au Worker du formulaire, sans adresse configurée refusés proprement', async () => {
  const { default: worker, relayerAvis } = await import('../site/_worker.js');
  const vus = [];
  const rec = async (url, init) => { vus.push({ url, body: init.body, origin: init.headers.origin }); return new Response('{"ok":true}', { status: 201, headers: { 'content-type': 'application/json' } }); };
  const g = { entete: '', pied: '', bandeau: '', avis: 'https://actualites-contact.exemple.workers.dev/avis' };
  const post = new Request('https://actualites.fr/api/feedback/', { method: 'POST', headers: { origin: 'https://actualites.fr', 'content-type': 'application/x-www-form-urlencoded' }, body: 'fiche=elon-musk&vote=yes' });
  const r = await worker.fetch(post, { ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, null, rec, g);
  assert.equal(r.status, 201);
  assert.deepEqual(vus, [{ url: g.avis, body: 'fiche=elon-musk&vote=yes', origin: 'https://actualites.fr' }]);
  assert.equal((await relayerAvis(new Request('https://actualites.fr/api/feedback/', { method: 'POST', body: 'x' }), { avis: '' }, rec)).status, 503);
  assert.equal((await worker.fetch(new Request('https://actualites.fr/autre/', { method: 'POST' }), {}, null, rec, g)).status, 405);
  const { habiller } = await import('../site/_worker.js');
  assert.match(habiller('<head></head><header class="top">x</header>', { entete: '<header class="pg-head"></header>', pied: '', bandeau: '<div class="fiche-date">Forbes</div>' }), /<header class="pg-head"><\/header><div class="fiche-date">Forbes<\/div>/);
});

test('Portrait : la photo principale d’une fiche relue est remplacée par celle de config/portraits.json', async () => {
  const { habiller } = await import('../site/_worker.js');
  const p = JSON.parse(readFileSync(new URL('../config/portraits.json', import.meta.url), 'utf8'))['elon-musk'];
  const html = '<html><head></head><body><header class="top">x</header><img src="https://upload.wikimedia.org/a.jpg" data-portrait-fallbacks="[&quot;b&quot;]" fetchpriority="high" width="2126" height="2834" alt="Portrait de Elon Musk"><img src="https://upload.wikimedia.org/a.jpg" alt="galerie"><footer class="band">y</footer></body></html>';
  const g = { entete: '<header>N</header>', pied: '<footer>P</footer>', portraits: { 'elon-musk': p } };
  const out = habiller(html, g, '/milliardaires/elon-musk/');
  assert.match(out, /<img title="Photo U\.S\. Air Force[^"]*" src="https:\/\/www\.wikiberal\.org\/images\/7\/71\/Elon_Musk_en_2022\.jpg" data-portrait-fallbacks="\[\]" fetchpriority="high" width="471" height="700"/);
  assert.match(out, /<img src="https:\/\/upload\.wikimedia\.org\/a\.jpg" alt="galerie">/, 'galerie inchangée');
  assert.equal(habiller(html, g, '/milliardaires/jeff-bezos/').includes('wikiberal'), false, 'autres fiches inchangées');
});
