import test from 'node:test';
import assert from 'node:assert/strict';
import { addEmergingFortunes } from '../lib/fortunes-emergentes.mjs';
import { sitemaps } from '../lib/site.mjs';
const path = 'fortunes-emergentes/gurhan-kiziloz/index.html';
const fixtures = () => ({'milliardaires/index.html':'<main></main>','analyses/index.html':'<main></main>','milliardaires/index.json':'[]'});
test('Fortune émergente hors annuaire Forbes, page canonique et sources', () => {
  const files=fixtures(); addEmergingFortunes(files);
  assert.match(files[path], /rel="canonical" href="https:\/\/actualites.fr\/fortunes-emergentes\/gurhan-kiziloz\/"/);
  assert.match(files[path], /non vérifiée indépendamment/);
  assert.match(files[path], /Flux entrants/);
  assert.match(files[path], /264 M\$/);
  assert.match(files[path], /14 août 2026/);
  assert.match(files[path], /rectificatif confirme l’année 2026/);
  assert.doesNotMatch(files[path], /<meta name="robots" content="noindex/);
  assert.equal(files['milliardaires/index.json'],'[]');
});
test('Maillage et sitemap des deux pages', () => {
  const files=fixtures(); addEmergingFortunes(files);
  for (const p of ['milliardaires/index.html','analyses/index.html']) assert.match(files[p], /href="\/fortunes-emergentes\/"/);
  assert.match(files['fortunes-emergentes/index.html'], /href="\/fortunes-emergentes\/gurhan-kiziloz\/"/);
  const sitemap=sitemaps(Object.keys(files),'2026-12-30')['sitemap-site.xml'];
  assert.match(sitemap, /<loc>https:\/\/actualites.fr\/fortunes-emergentes\/gurhan-kiziloz\/<\/loc>/);
});
