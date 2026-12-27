// Formulaires 4/A : la ligne rectifiée remplace la ligne d'origine, elle ne s'y ajoute pas.
// Lignes réelles de la collecte (fixtures/sec/lignes-rectificatifs-20261227.json, provenance dans fixtures/sec/README.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { insidersView, sansRemplacees } from '../lib/form4.mjs';
import { buildPages, letterData } from '../lib/pages.mjs';
import { corrigerJournal, journalEntries } from '../lib/journal.mjs';

const lire = () => JSON.parse(readFileSync(new URL('../fixtures/sec/lignes-rectificatifs-20261227.json', import.meta.url), 'utf8'));
const de = (rows, re) => rows.filter(r => re.test(r.issuer.name));

test('Star Bulk, Santander Brasil, Farmers & Merchants : seul le montant rectifié reste', () => {
  const rows = sansRemplacees(lire());
  assert.deepEqual(de(rows, /star bulk/i).map(r => [r.form, r.value]), [['4/A', 56340]]);
  assert.deepEqual(de(rows, /santander/i).map(r => [r.form, r.value]), [['4/A', 34867.44]]);
  assert.deepEqual(de(rows, /farmers/i).map(r => [r.form, r.price]), [['4/A', 18.67]]);
});

test('Prix identique : l’opération redéclarée n’est comptée qu’une fois', () => {
  const life = de(sansRemplacees(lire()), /life360/i);
  for (const shares of [31962, 2007, 66031]) assert.deepEqual(life.filter(r => r.code === 'S' && r.shares === shares).map(r => r.form), ['4/A']);
});

test('Quantité différente : aucun rapprochement deviné, les deux lignes restent (Dorman)', () => {
  const dorman = de(sansRemplacees(lire()), /dorman/i);
  assert.ok(dorman.some(r => r.form === '4' && r.shares === 1739), 'ordre éclaté par le rectificatif');
  assert.deepEqual(dorman.filter(r => r.shares === 256).map(r => r.form), ['4/A']);
});

test('Une ligne rectifiée remplace une seule ligne, jamais une déclaration plus récente ni un autre déclarant', () => {
  const [origine, rectifiee] = de(lire(), /star bulk/i);
  const jumelle = { ...origine, id: 'jumelle', index: 1 };
  assert.equal(sansRemplacees([origine, jumelle, rectifiee]).length, 2);
  assert.equal(sansRemplacees([{ ...origine, filingDate: '2026-12-24' }, rectifiee]).length, 2);
  assert.equal(sansRemplacees([{ ...origine, owners: [{ ...origine.owners[0], cik: '0000000001' }] }, rectifiee]).length, 2);
  assert.equal(sansRemplacees([origine]).length, 1);
});

test('Rectificatif du rectificatif : le dernier seul reste', () => {
  const [origine, rectifiee] = de(lire(), /star bulk/i);
  const seconde = { ...rectifiee, id: 'seconde', accession: '0002011929-26-000099', filingDate: '2026-12-23', price: 28.2, value: 56400 };
  assert.deepEqual(sansRemplacees([origine, rectifiee, seconde]).map(r => r.id), ['seconde']);
});

test('Classement, fiche, lettre et journal : le montant erroné disparaît', () => {
  const rows = lire();
  const state = { insiders: Object.fromEntries(rows.map(r => [r.id, r])) };
  const vue = insidersView(state, { nowMs: Date.parse('2026-12-24T08:00:00Z'), portfolio: { companies: [] }, days: 30 });
  assert.deepEqual(de(vue.ventes, /star bulk/i).map(r => r.value), [56340]);
  const { files } = buildPages({ rows, portfolio: { companies: [] }, billionaires: {}, nowIso: '2026-12-24T08:00:00Z' });
  const fiche = files['societe/star-bulk-carriers-corp/index.html'];
  assert.doesNotMatch(fiche, /112\s680\s000/);
  assert.match(fiche, /56\s340/);
  const lettre = letterData(rows, { day: '2026-12-23', nowIso: '2026-12-23T06:00:00Z' });
  assert.deepEqual(de(lettre.etatsUnis.ventes, /star bulk/i).map(r => r.value), [56340]);
  const avant = journalEntries(de(rows, /star bulk/i), { at: '2026-12-22T20:00:00Z' });
  const apres = corrigerJournal(avant, rows);
  assert.deepEqual(apres.map(e => e.montant), [null, 56340]);
  assert.match(apres[0].texte, /rectifiée depuis/);
  assert.deepEqual(corrigerJournal(apres, rows), apres, 'idempotent');
});
