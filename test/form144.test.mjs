// Formulaire 144 : trois avis réels réduits (fixtures/sec/avis144-*.txt). Les variantes (proche, trust, montants
// douteux, flux, formulaire 4) sont fictives et ne testent que la logique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { executedSale, notices, parseSubmission144, queue144, ranking, salesIndex, sellerProfile, submissionPath } from '../lib/form144.mjs';
import { emptyState, pruneState } from '../lib/store.mjs';
import { runCollection } from '../lib/pipeline.mjs';
import { buildSite } from '../lib/site.mjs';

const fixture = a => readFileSync(new URL(`../fixtures/sec/avis144-${a}.txt`, import.meta.url), 'utf8');
const BROADCOM = '0001921094-26-001367', LIFTOFF = '0001958244-26-000828', QUANTUM = '0001505034-26-000005';
const nowIso = '2026-12-24T00:30:00.000Z';
const url = a => `https://www.sec.gov/Archives/edgar/data/1/${a.replaceAll('-', '')}/${a}-index.htm`;
const record = (a, change = {}) => ({ status: 'ok', at: nowIso, accession: a, url: url(a), ...parseSubmission144(fixture(a)), ...change });

test('avis réels : montant, titres, date, qualité, plan et impôt', () => {
  const b = parseSubmission144(fixture(BROADCOM));
  assert.deepEqual([b.form, b.issuer.name, b.seller.name, b.seller.profile, b.shares, b.value, b.currency, b.approxDate, b.filingDate, b.plan, b.tax],
    ['144', 'Broadcom Inc.', 'TAN HOCK E', 'dirigeant', 25000, 9754312, 'USD', '2026-12-23', '2026-12-23', false, false]);
  assert.deepEqual(b.seller.roles, ['Dirigeant', 'Administrateur']);
  assert.match(b.seller.cik, /^\d{10}$/);
  const l = parseSubmission144(fixture(LIFTOFF));
  assert.deepEqual([l.issuer.name, l.shares, l.value, l.plan, l.planDate], ['Liftoff Mobile, Inc.', 9108, 308852.28, true, '2026-09-01']);
  assert.equal(parseSubmission144(fixture(QUANTUM)).tax, true);
});

test('proches et trusts privés jamais nommés, sociétés nommées', () => {
  assert.equal(sellerProfile(['Member of immediate family of any of the foregoing'], 'Exemple Fictif').name, null);
  assert.equal(sellerProfile(['Stakeholder'], 'Exemple Living Trust').name, null);
  assert.equal(sellerProfile(['Principal Shareholder'], 'Exemple Fictif').name, null);
  assert.equal(sellerProfile(['May be deemed affiliate'], 'Exemple LLC').name, 'Exemple LLC');
  const proche = parseSubmission144(fixture(BROADCOM).replace(/<relationshipToIssuer>[^<]*</g, '<relationshipToIssuer>Member of immediate family<'));
  assert.ok(!JSON.stringify(proche).includes('TAN HOCK'));
  assert.equal(proche.seller.cik, null);
});

test('montants : devise tue hors place américaine, valeur impossible signalée et non classée', () => {
  const b3 = parseSubmission144(fixture(BROADCOM).replace(/<securitiesExchangeName>[^<]*/, '<securitiesExchangeName>B3'));
  assert.equal(b3.currency, null);
  const faux = parseSubmission144(fixture(BROADCOM).replace('>9754312.00<', '>9754312000.00<'));
  assert.equal(faux.doubtful, true);
  const list = [record(BROADCOM), record(LIFTOFF, { doubtful: true }), record(QUANTUM)];
  assert.deepEqual(ranking(list, nowIso).map(n => n.accession), [BROADCOM]);
  assert.throws(() => parseSubmission144('<XML><autre/></XML>'), /sans document XML/);
});

test('suite : seule une cession du même déclarant, à partir de la date annoncée', () => {
  const n = record(BROADCOM);
  const sale = (date, cik = n.seller.cik, direction = 'vente') => ({ source: 'sec', direction, date, issuer: { cik: n.issuer.cik }, owners: [{ cik }], url: url('0000000001-26-000001') });
  const find = (...rows) => executedSale(n, salesIndex(rows))?.date || null;
  assert.equal(find(sale('2026-12-21')), null, 'la vente de l’avant-veille relève d’un autre avis');
  assert.equal(find(sale('2026-12-24'), sale('2026-12-23')), '2026-12-23');
  assert.equal(find(sale('2026-12-23', '0000000009')), null);
  assert.equal(find(sale('2026-12-23', n.seller.cik, 'autre')), null);
  assert.equal(find(sale('2027-04-01')), null);
});

test('file de lecture : avis déjà lus et abandonnés écartés, chemin contrôlé', () => {
  const f = (accession, form = '144') => ({ id: 'sec:' + accession, accession, form, source: 'sec', filingDate: '2026-12-23', url: url(accession) });
  const state = { regulatoryFilings: { a: f(BROADCOM), b: f(LIFTOFF), c: f(QUANTUM), d: f('0000000002-26-000002', 'SCHEDULE 13D') },
    notices144: { [BROADCOM]: { status: 'ok' }, [LIFTOFF]: { status: 'erreur', attempts: 3 } } };
  assert.deepEqual(queue144(state, nowIso).map(q => q.accession), [QUANTUM]);
  assert.equal(submissionPath(url(BROADCOM).replace('www.sec.gov', 'example.org'), BROADCOM), null);
  const kept = { ...emptyState(), notices144: { x: record(BROADCOM) } };
  pruneState(kept, Date.parse(nowIso) + 121 * 86_400_000);
  assert.equal(Object.keys(kept.notices144).length, 0);
});

test('collecte : flux 144 lu, avis enregistré une seule fois, vue publique', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'avis144-'));
  const portfolioFile = path.join(dir, 'portfolio.json');
  await writeFile(portfolioFile, JSON.stringify({ version: 1, companies: [] }));
  const flux = `<feed><entry><title>144 - Broadcom Inc. (0001730168) (Subject)</title><link href="https://www.sec.gov/Archives/edgar/data/1730168/${BROADCOM.replaceAll('-', '')}/${BROADCOM}-index.htm"/><summary>&lt;b&gt;Filed:&lt;/b&gt; 2026-12-23</summary><updated>2026-12-23T18:00:00-05:00</updated><category term="144"/><id>urn:tag:sec.gov,2008:accession-number=${BROADCOM}</id></entry></feed>`;
  let lectures = 0;
  const get = async u => {
    if (u.includes('getcurrent&type=144&owner=include')) return flux;
    if (u.includes('getcurrent')) return '<feed></feed>';
    if (u.endsWith(BROADCOM + '.txt')) { lectures++; return fixture(BROADCOM); }
    throw Object.assign(new Error('HTTP 404'), { code: 'http_404' });
  };
  const client = { stats: { requests: 0, bytes: 0 }, getText: get, getJSON: get, getBuffer: get };
  const env = { SEC_USER_AGENT: 'Test Org test@example.org', AMF: '0', CONGRES: '0', SENAT: '0', LETTRE: '0' };
  await runCollection({ stateDir: dir, nowIso, client, portfolioFile, env });
  await runCollection({ stateDir: dir, nowIso: '2026-12-24T01:30:00.000Z', client, portfolioFile, env });
  assert.equal(lectures, 1);
  const pub = JSON.parse(await readFile(path.join(dir, 'public/dirigeants.json'), 'utf8'));
  assert.deepEqual(pub.intentions.map(i => [i.issuer.name, i.value, i.executed]), [['Broadcom Inc.', 9754312, null]]);
});

test('site : page indexée seulement si des avis sont lus, jamais présentés comme des ventes', () => {
  const portfolio = { companies: [] };
  const page = 'intentions-de-vente/index.html';
  const vide = buildSite({ portfolio, nowIso }).files;
  assert.match(vide[page], /noindex/);
  const state = { notices144: { a: record(BROADCOM), b: record(QUANTUM) } };
  const { files, stats } = buildSite({ portfolio, nowIso, state });
  assert.deepEqual(stats.intentions, { avis: 2, executes: 0 });
  assert.ok(files['sitemap-site.xml'].includes('https://actualites.fr/intentions-de-vente/'));
  assert.match(files[page], /TAN HOCK E/);
  assert.match(files[page], /Aucun formulaire 4 correspondant lu/);
  assert.ok(!files[page].includes('\u2014'), 'tiret cadratin interdit');
  assert.equal(notices(state, '2027-03-01T00:00:00Z').length, 0);
});
