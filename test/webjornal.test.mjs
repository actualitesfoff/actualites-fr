// Données fictives, pour la logique seulement (aucune société ni personne réelle).
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { byBody, currentMonth, flagPrices, readYear, unzip } from '../webjornal/cvm.mjs';
import { currency, groupTrades, role, secTrades } from '../webjornal/sec.mjs';
import { of, shortName, slug } from '../webjornal/nomes.mjs';
import { esc, money } from '../webjornal/paginas.mjs';
import { build } from '../webjornal/gerar.mjs';
import worker, { fileFor } from '../webjornal/worker.js';

function zip(files) {
  const parts = [], central = []; let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text, 'latin1')), n = Buffer.from(name);
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    parts.push(local, n, data); central.push(c, n); offset += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}
const DOC = 'CNPJ_Companhia;Data_Referencia;Versao;Data_Entrega;Link_Download';
const OPS = 'CNPJ_Companhia;Nome_Companhia;Data_Referencia;Versao;Tipo_Empresa;Tipo_Cargo;Tipo_Movimentacao;Tipo_Ativo;Caracteristica_Valor_Mobiliario;Data_Movimentacao;Quantidade;Preco_Unitario;Volume';
const op = (cnpj, v, move, price, extra = {}) => [cnpj, `EMPRESA ${cnpj} S.A.`, '2026-11-01', v, extra.type || 'Companhia', 'Controlador ou Vinculado', move, 'Ações', 'ON', '2026-11-05', 100, price, price * 100].join(';');
const year = (docs, ops) => zip({ 'vlmo_cia_aberta_2026.csv': [DOC, ...docs].join('\n'), 'vlmo_cia_aberta_con_2026.csv': [OPS, ...ops].join('\n') });

test('CVM : seule la dernière version compte, titres d’autres sociétés et autres mouvements exclus', () => {
  const y = readYear(year(['1;2026-11-01;1;2026-12-05;', '1;2026-11-01;2;2026-12-09;https://www.rad.cvm.gov.br/x'],
    [op(1, 1, 'Compra à vista', 9), op(1, 2, 'Compra à vista', 10), op(1, 2, 'Doação (donatário)', 10), op(1, 2, 'Venda à vista', 10, { type: 'Controlada' })]));
  assert.equal(y.rows.length, 1); assert.equal(y.rows[0].value, 1000); assert.equal(y.rows[0].body, 'Controlador');
  assert.deepEqual(y.filings.map(f => [f.delivered, f.url]), [['2026-12-09', 'https://www.rad.cvm.gov.br/x']]);
  assert.throws(() => unzip(Buffer.alloc(40)), /répertoire central/);
});
test('CVM : prix aberrant signalé et exclu des totaux', () => {
  const y = readYear(year(['1;2026-11-01;1;2026-12-05;'], [10, 11, 10, 1000].map(p => op(1, 1, 'Compra à vista', p))));
  const [g] = byBody(flagPrices(y.rows));
  assert.equal(g.bought, 3100); assert.equal(g.ops.filter(o => o.suspect).length, 1);
});
test('CVM : un mois à peine commencé n’est pas affiché', () => {
  const f = (month, n) => Array.from({ length: n }, () => ({ month }));
  assert.equal(currentMonth([...f('2026-10', 100), ...f('2026-11', 90), ...f('2026-12', 8)]), '2026-11');
});
const row = (o = {}) => ({ id: 'a', source: 'sec', form: '4', filingDate: '2026-12-10', date: '2026-12-08', url: 'https://www.sec.gov/x', issuer: { name: 'Cosan S.A.' },
  owners: [{ cik: '1', name: 'Silva Ana', roles: ['Administrateur'] }], direction: 'achat', shares: 100, price: 5, value: 500, security: 'Common', ...o });
test('SEC : devise lue dans les notes, inconnue sinon', () => {
  assert.equal(currency({ notes: [{ text: 'Amounts stated in Brazilian reais.' }] }), 'BRL');
  assert.equal(currency({ notes: [{ text: 'Equivalent to R$ 27.77 per share. Amounts presented were converted into U.S. dollars at the exchange rate of R$ 5,7338' }] }), 'USD');
  assert.equal(currency({ notes: [{ text: 'The price was converted from Brazilian Real (BRL) to U.S. Dollars (USD)' }] }), 'USD');
  assert.equal(currency({ security: 'Preference shares' }), null);
  assert.equal(currency({ security: 'American Depositary Receipts (ADR)' }), 'USD');
});
test('SEC : le rectificatif remplace l’original, le reste est regroupé et conservé', () => {
  const rows = secTrades([row(), row({ id: 'b', form: '4/A', filingDate: '2026-12-11', shares: 110 }), row({ id: 'c', date: '2026-12-09' }), row({ id: 'd', issuer: { name: 'Autre Inc.' } })]);
  assert.deepEqual(rows.map(r => r.id), ['b', 'c']);
  const [g] = groupTrades(rows);
  assert.equal(g.trades, 2); assert.equal(g.shares, 210); assert.equal(g.from, '2026-12-08');
  assert.equal(secTrades([], rows).length, 2);
  assert.equal(secTrades([row({ price: 48427, value: 4842700 })])[0].value, null);
});
test('SEC : un titre partiel est cité, pas traduit', () => {
  assert.equal(role(['Dirigeant : Chief Financial Officer']), 'diretoria financeira');
  assert.equal(role(['Dirigeant : US CEO & Chief Growth Officer']), 'diretoria (US CEO & Chief Growth Officer)');
  assert.equal(role(['Dirigeant : See Remarks']), 'diretoria');
});
test('Textes : noms, montants et échappement', () => {
  assert.equal(shortName('BANCO DO BRASIL S.A.'), 'Banco do Brasil'); assert.equal(of('Banco do Brasil'), 'do Banco do Brasil');
  assert.equal(slug('C&A Modas'), 'c-e-a-modas');
  assert.equal(money(1_600_000), '1,6 milhão'); assert.equal(money(80_661_759), '80,7 milhões'); assert.equal(money(999_960), '1,0 milhão');
  assert.equal(esc('<a "b">'), '&#60;a &#34;b&#34;&#62;');
});
test('Site : pages produites, contenu des sources échappé, mois vide refusé', () => {
  const ids = Array.from({ length: 25 }, (_, i) => i + 1);
  const y = readYear(year(ids.map(i => `${i};2026-11-01;1;2026-12-09;`), ids.map(i => op(i, 1, i % 2 ? 'Compra à vista' : 'Venda à vista', i))));
  const files = build({ years: [y], insiders: [row({ owners: [{ cik: '1', name: '<script>x', roles: [] }] })], now: '2026-12-20T00:00:00Z' });
  assert.match(files['index.html'], /Controladores da Empresa 25 compraram/); assert.ok(!files['index.html'].includes('<script>x'));
  assert.ok(files['empresa/empresa-1.html'] && files['sitemap.xml'].includes('/empresa/empresa-1<'));
  assert.ok(!Object.values(files).some(t => / style="/.test(t)));
  const few = readYear(year(['1;2026-11-01;1;2026-12-09;'], [op(1, 1, 'Compra à vista', 5)]));
  assert.throws(() => build({ years: [few], insiders: [], now: '2026-12-20T00:00:00Z' }), /anormalement vide/);
});
test('Worker : chemins limités, adresse de test non indexée', async () => {
  assert.equal(fileFor('/empresa/vale'), 'empresa/vale.html'); assert.equal(fileFor('/empresa/../x'), null); assert.equal(fileFor('/autre'), null);
  const r = await worker.fetch(new Request('https://webjornal.exemplo.workers.dev/robots.txt'), {}, {});
  assert.match(await r.text(), /Disallow: \//);
  assert.equal((await worker.fetch(new Request('https://webjornal.com/nada'), {}, {})).status, 404);
  assert.equal((await worker.fetch(new Request('https://www.webjornal.com/sobre'), {}, {})).headers.get('location'), 'https://webjornal.com/sobre');
});
