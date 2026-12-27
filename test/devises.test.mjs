// Devise des formulaires 4 : le formulaire n'a pas de champ de devise, seule une note ou le libellé du titre la révèle.
// Lignes réelles de la collecte (fixtures/sec/lignes-devises-20261227.json, provenance dans fixtures/sec/README.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregateByFiling, compactInsider, declaredCurrency, insidersView, normalizeInsiderRow } from '../lib/form4.mjs';
import { currencyOf, letterData, money, totals } from '../lib/pages.mjs';
import { insiderLine } from '../lib/render.mjs';
import { journalEntries } from '../lib/journal.mjs';
import { monthlyAmounts } from '../lib/historiques.mjs';
import { prixDeclares } from '../lib/croisements.mjs';

const lire = () => JSON.parse(readFileSync(new URL('../fixtures/sec/lignes-devises-20261227.json', import.meta.url), 'utf8')).map(normalizeInsiderRow);
const de = (rows, re) => rows.filter(r => re.test(r.issuer.name));
const plat = s => s.replace(/[\u00a0\u202f]/g, ' ');

test('Cosan : montant déclaré en réaux par une note, jamais affiché ni additionné en dollars', () => {
  const [cosan] = de(lire(), /cosan/i);
  assert.equal(cosan.currency, 'BRL');
  assert.equal(currencyOf(cosan), 'BRL');
  assert.equal(cosan.value, 502400, 'montant déclaré, non converti');
  assert.equal(plat(money(cosan.value, currencyOf(cosan), cosan.currency)), '502 400 R$');
  assert.deepEqual(totals(aggregateByFiling([cosan])).achat, { BRL: 502400 });
  assert.equal(monthlyAmounts([cosan], 'achat'), '1 hors total');
  assert.equal(compactInsider(cosan).currency, 'BRL');
  const ligne = insiderLine(compactInsider(cosan));
  assert.equal(plat(ligne.value), '502 400 R$');
  assert.match(plat(ligne.what), /à 3,14 R\$/);
  assert.equal(journalEntries([cosan], { at: '2026-12-14T10:00:00Z' })[0].devise, 'BRL');
  assert.equal(prixDeclares([cosan]).size, 0, 'un prix en réaux ne valorise pas une ligne en dollars');
});

test('Bradesco : titre de la Bourse de São Paulo sans note de conversion, devise non précisée', () => {
  const rows = de(lire(), /bradesco/i);
  assert.equal(rows.length, 2);
  for (const r of rows) {
    assert.equal(r.currency, 'devise non précisée');
    assert.equal(currencyOf(r), null);
  }
  assert.equal(plat(insiderLine(compactInsider(rows[0])).value), '400 728 devise non précisée');
  assert.deepEqual(totals(aggregateByFiling(rows)).vente, {});
});

test('Montants convertis en dollars par le déclarant, ou dollars par défaut : inchangés', () => {
  const autres = lire().filter(r => !/cosan|bradesco/i.test(r.issuer.name));
  assert.deepEqual([...new Set(autres.map(r => r.issuer.name.split(' ')[0].toUpperCase()))].sort(),
    ['AMBEV', 'BANCO', 'BRASILAGRO', 'LI', 'RESTAURANT', 'STAR', 'TAIWAN']);
  for (const r of autres) {
    assert.equal('currency' in r, false, r.issuer.name);
    assert.equal(currencyOf(r), 'USD');
    assert.equal('currency' in compactInsider(r), false);
  }
});

test('Relecture idempotente : une devise mémorisée à tort est corrigée au passage suivant', () => {
  const [ambev] = de(lire(), /ambev/i);
  assert.equal('currency' in normalizeInsiderRow({ ...ambev, currency: 'BRL' }), false);
  const [cosan] = de(lire(), /cosan/i);
  assert.equal(normalizeInsiderRow({ ...cosan }).currency, 'BRL');
});

test('Reconnaissance de la devise (phrases fictives)', () => {
  const lu = (text, security = 'Common Stock') => declaredCurrency({ security, notes: [{ id: 'F1', text }] });
  assert.equal(lu('All prices are expressed in Canadian dollars.'), 'CAD');
  assert.equal(lu('The price is reported in euros.'), 'EUR');
  assert.equal(lu('Amounts stated in Brazilian reais. Converted to U.S. dollars at R$ 5.70.'), null);
  assert.equal(lu('The price reported in Column 4 is a weighted average price.'), null);
  assert.equal(lu('Shares held by a trust.', 'Series A Preferred Stock'), null);
});

test('Classements et lettre : pas de comparaison entre réaux et dollars', () => {
  const rows = lire();
  const state = { insiders: Object.fromEntries(rows.map(r => [r.id, r])) };
  const vue = insidersView(state, { nowMs: Date.parse('2026-12-23T08:00:00Z'), portfolio: { companies: [] }, days: 30 });
  const noms = [...vue.achats, ...vue.ventes].map(r => r.issuer.name).join(' | ');
  assert.doesNotMatch(noms, /cosan|bradesco/i);
  assert.match(noms, /ambev/i);
  const lettre = letterData(rows, { day: '2026-12-15', nowIso: '2026-12-15T06:00:00Z' });
  const cosan = lettre.etatsUnis.achats.find(g => /cosan/i.test(g.issuer.name));
  assert.equal(cosan.currency, 'BRL');
  assert.equal(lettre.etatsUnis.achats.at(-1), cosan, 'devise étrangère après les montants en dollars');
});
