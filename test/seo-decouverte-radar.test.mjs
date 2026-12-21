import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Radar : canonique de production et liens HTML accessibles sans JavaScript', () => {
  const html = read('site/radar/index.html');
  assert.match(html, /<link rel="canonical" href="https:\/\/actualites\.fr\/radar\/">/);
  assert.doesNotMatch(html, /version de préproduction/i);
  for (const route of ['/societes/', '/dirigeants/', '/lettre/', '/analyses/', '/methode/', '/sources/']) {
    assert.ok(html.includes('href="' + route + '"'), 'Lien absent : ' + route);
  }
  assert.match(html, /<noscript>/);
  assert.match(html, /id="rd-grid"/);
  assert.match(html, /src="radar.js"/);
});

test('Accueil : aucun compteur historique présenté par défaut comme actuel', () => {
  const html = read('site/index.html');
  const js = read('site/assets/salle.mjs');
  for (const id of ['st-sec', 'st-amf', 'st-tard', 'st-rem']) {
    assert.ok(html.includes('<b id="' + id + '">—</b>'));
    assert.ok(js.includes("num('" + id + "'"));
  }
  assert.doesNotMatch(html, /Relevé publié le 9 déc\. 2026 à 20:27/);
  assert.match(html, /id="st-src"/);
});

test('Robots : découverte directe du sitemap du site financier', () => {
  const robots = read('site/robots.txt');
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Sitemap: https:\/\/actualites\.fr\/sitemap-site\.xml$/m);
});
