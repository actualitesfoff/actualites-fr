import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkBuild, continuity, profiles } from '../scripts/controle-continuite.mjs';
import { emptyState, pruneState, RETENTION } from '../lib/store.mjs';

const xml = (...urls) => '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(p => '<url><loc>https://actualites.fr' + p + '</loc></url>').join('') + '</urlset>';
test('continuité : détecte une suppression de fiche, pas un ajout ni une page éditoriale', () => {
  const prior = xml('/societe/a/', '/dirigeant/b/', '/analyses/ancien/');
  assert.deepEqual(continuity(prior, xml('/societe/a/', '/societe/c/')), {before:2, after:2, lost:['/dirigeant/b/']});
  assert.deepEqual(continuity(prior, xml('/societe/a/', '/dirigeant/b/', '/societe/c/')).lost, []);
});
test('continuité : échoue si le sitemap est invalide, vide ou non canonique', () => {
  for (const bad of ['<html>Erreur</html>', xml('/'), '<urlset><loc>https://autre.fr/societe/a/</loc></urlset>']) assert.throws(() => profiles(bad));
});
test('continuité : détecte un fichier HTML annoncé mais absent', () => {
  const dist = mkdtempSync(join(tmpdir(), 'continuite-'));
  try {
    mkdirSync(join(dist, 'societe/a'), {recursive:true});
    writeFileSync(join(dist, 'societe/a/index.html'), '<html>test</html>');
    const data = xml('/societe/a/', '/dirigeant/b/');
    assert.deepEqual(checkBuild(data, data, dist).missingFiles, ['/dirigeant/b/']);
  } finally { rmSync(dist, {recursive:true, force:true}); }
});
test('rétention : marché 90 jours, portefeuille et AMF restent à 400 jours', () => {
  const now = Date.parse('2026-12-30T00:00:00Z'), state = emptyState();
  const day = n => new Date(now - n * 86400000).toISOString().slice(0, 10);
  for (const [id, age, ext] of [['marché30',30,{}],['marché90',90,{}],['marché91',91,{}],['portefeuille',300,{scope:'portefeuille'}],['amf',300,{source:'amf'}],['ancien',401,{source:'amf'}]]) {
    state.insiders[id] = {id, date:day(age), ...ext};
  }
  pruneState(state, now);
  assert.deepEqual(Object.keys(state.insiders).sort(), ['amf','marché30','marché90','portefeuille'].sort());
  assert.equal(RETENTION.insiderMarketRows, 30000);
});
test('rétention : le plafond marché reste effectif', () => {
  const now = Date.parse('2026-12-30T00:00:00Z'), state = emptyState();
  for (let i=0; i<=RETENTION.insiderMarketRows; i++) state.insiders[i] = {id:String(i),date:'2026-12-29'};
  pruneState(state, now);
  assert.equal(Object.keys(state.insiders).length, 30000);
});
