// Données fictives, pour la logique seulement (aucune société ni personne réelle).
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { byBody, currentMonth, flagPrices, readYear, unzip } from '../webjornal/cvm.mjs';
import { currency, groupTrades, role, secTrades } from '../webjornal/sec.mjs';
import { of, shortName, slug } from '../webjornal/nomes.mjs';
import { esc, money } from '../webjornal/paginas.mjs';
import { build } from '../webjornal/gerar.mjs';
import worker, { INDEXNOW_KEY, fileFor, readForm, slice } from '../webjornal/worker.js';
import { readAccounts, readNews, readReference } from '../webjornal/fundamentos.mjs';
import { rankings } from '../webjornal/dossie.mjs';
import { LEGAL } from '../webjornal/legal.mjs';
import { changed } from '../webjornal/avisar.mjs';
import { SECTORS, readSectors, readTickers, sector } from '../webjornal/cadastro.mjs';
import { GUIDES } from '../webjornal/guias.mjs';
import { csv as pressCsv, researchPages } from '../webjornal/imprensa.mjs';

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
test('CVM : prix isolé, comparé à l’année quand le mois ne suffit pas', () => {
  const r = (month, price) => ({ cnpj: '1', kind: 'ON', month, price });
  const rows = [...[36, 37, 38, 39, 38].map((p, i) => r('2026-0' + (i + 1), p)), r('2026-06', 0.38), r('2026-07', 9)];
  assert.deepEqual(flagPrices(rows).map(x => x.suspect), [false, false, false, false, false, true, false]);
});
test('Cadastro : secteurs regroupés, codes en vigueur de la dernière version', () => {
  assert.equal(sector('Emp. Adm. Part. - Energia Elétrica').name, 'Energia elétrica'); assert.equal(sector('Bolsas de Valores/Mercadorias e Futuros').name, 'Bancos e serviços financeiros');
  assert.equal(sector('Emp. Adm. Part. - Sem Setor Principal').name, 'Holdings e participações'); assert.equal(sector(''), null);
  assert.equal(new Set(SECTORS.map(x => slug(x[1]))).size, SECTORS.length);
  const s = readSectors(Buffer.from('CNPJ_CIA;SETOR_ATIV;SIT\n1;Bancos;ATIVO\n1;Alimentos;CANCELADA', 'latin1'));
  assert.equal(s.get('1').icon, 'banco');
  const line = (v, kind, code, end = '') => `1;${v};${kind};${code};B3;${end}`;
  const t = readTickers(zip({ 'fca_cia_aberta_valor_mobiliario_2026.csv': ['CNPJ_Companhia;Versao;Valor_Mobiliario;Codigo_Negociacao;Sigla_Entidade_Administradora;Data_Fim_Negociacao',
    line(1, 'Ações Ordinárias', 'OLDX3'), line(2, 'Ações Ordinárias', 'TEST3'), line(2, 'Ações Preferenciais', 'TEST4', '2026-02-01'), line(2, 'Debêntures', 'TEST11'), line(2, 'Units', 'n/a')].join('\n') }));
  assert.deepEqual(t.get('1'), ['TEST3']);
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
  assert.equal(shortName('BANCO DO BRASIL S.A.'), 'Banco do Brasil'); assert.equal(of('Banco do Brasil'), 'do Banco do Brasil'); assert.equal(of('Itaú Unibanco'), 'do Itaú Unibanco'); assert.equal(of('Vale'), 'da Vale');
  assert.equal(slug('C&A Modas'), 'c-e-a-modas');
  assert.equal(money(1_600_000), '1,6 milhão'); assert.equal(money(80_661_759), '80,7 milhões'); assert.equal(money(999_960), '1,0 milhão');
  assert.equal(esc('<a "b">'), '&#60;a &#34;b&#34;&#62;');
});
test('Site : pages produites, contenu des sources échappé, mois vide refusé', () => {
  const ids = Array.from({ length: 25 }, (_, i) => i + 1);
  const y = readYear(year(ids.map(i => `${i};2026-11-01;1;2026-12-09;`), ids.map(i => op(i, 1, i % 2 ? 'Compra à vista' : 'Venda à vista', i))));
  const files = build({ years: [y], insiders: [row({ owners: [{ cik: '1', name: '<script>x', roles: [] }] })], now: '2026-12-20T00:00:00Z' });
  assert.match(files['index.html'], /Controladores da Empresa 25 compraram/); assert.ok(!files['index.html'].includes('<script>x'));
  assert.match(files['sitemap.xml'], /guia\/como-apurar-dados-cvm<\/loc><lastmod>2026-12-31/);
  const items=files['feed.xml'].match(/<item>[^]*?<\/item>/g);
  assert.equal(items.filter(x=>x.includes('<pubDate>')).length,3);
  assert.ok(items.filter(x=>x.includes('<pubDate>')).every(x=>x.includes('/guia/')));
  assert.ok(files['empresa/empresa-1.html'] && files['sitemap.xml'].includes('/mes/2026-11<'));
  assert.ok(!Object.values(files).some(t => / style="/.test(t)));
  assert.match(files['mes/2026-11.html'], /Fontes e como citar/);
  assert.match(files['pessoa/script-x.html'], /SEC EDGAR: declarações públicas/);
  assert.match(files['estudos/concentracao.html'], /Maiores compras/);
  assert.match(files['estudos/concentracao.html'], /Maiores vendas/);
  assert.match(files['llms.txt'], /estudos\/concentracao/);
  assert.match(files['sitemap.xml'], /estudos\/concentracao</);
  const schema = html => Array.from(html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g), m => JSON.parse(m[1]));
  assert.ok(schema(files['mes/2026-11.html']).some(s => s['@type'] === 'WebPage' && s.citation[0].url.endsWith('vlmo')));
  assert.ok(schema(files['pessoa/script-x.html']).some(s => s.about?.['@type'] === 'Person'));
  assert.match(files['mes/2026-11.html'], /25 empresas/); assert.ok(files['ano/2026.html'] && files['grupo/controladores.html'] && files['pessoa/script-x.html'] && files['guia/' + GUIDES[0].id + '.html']);
  // Page presque vide : consultable, mais ni indexée ni dans le plan du site. Un nom reçu d'une source reste échappé.
  const many = readYear(year(ids.map(i => `${i};2026-11-01;1;2026-12-09;`), ids.flatMap(i => Array.from({ length: i === 1 ? 5 : 1 }, () => op(i, 1, 'Compra à vista', 10)))));
  const site = build({ years: [many], insiders: [], now: '2026-12-20T00:00:00Z' });
  assert.ok(site['sitemap.xml'].includes('/empresa/empresa-1<') && !site['sitemap.xml'].includes('/empresa/empresa-2<')); assert.match(site['empresa/empresa-2.html'], /noindex,follow/);
  // Tous les liens internes mènent à une page produite.
  const known = new Set(Object.keys(files));
  for (const [name, html] of Object.entries(files)) if (name.endsWith('.html')) for (const [, url] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) assert.ok(known.has(fileFor(url)), `${name} : ${url}`);
  const few = readYear(year(['1;2026-11-01;1;2026-12-09;'], [op(1, 1, 'Compra à vista', 5)]));
  assert.throws(() => build({ years: [few], insiders: [], now: '2026-12-20T00:00:00Z' }), /anormalement vide/);
});
test('Worker : chemins limités, adresse de test non indexée', async () => {
  assert.equal(fileFor('/empresa/vale'), 'empresa/vale.html'); assert.equal(fileFor('/empresa/../x'), null); assert.equal(fileFor('/a/b/c'), null); assert.equal(fileFor('/.well-known/security.txt'), 'security.txt');
  assert.equal(fileFor('/mes/2026-11'), 'mes/2026-11.html'); assert.equal(fileFor('/midia/rio.mp4'), 'midia/rio.mp4'); assert.equal(fileFor('/midia/x.svg'), null);
  const bytes = new Uint8Array([0, 1, 2, 3, 4]).buffer, part = range => { const s = slice(bytes, range); return s && [s.status, s.body && [...new Uint8Array(s.body)], s.headers['content-range']]; };
  assert.deepEqual(part('bytes=0-1'), [206, [0, 1], 'bytes 0-1/5']); assert.deepEqual(part('bytes=3-'), [206, [3, 4], 'bytes 3-4/5']); assert.deepEqual(part('bytes=-2'), [206, [3, 4], 'bytes 3-4/5']);
  assert.deepEqual(part('bytes=9-'), [416, null, 'bytes */5']); assert.equal(part(null), null);
  const r = await worker.fetch(new Request('https://webjornal.exemplo.workers.dev/robots.txt'), {}, {});
  assert.match(await r.text(), /Disallow: \//);
  assert.equal((await worker.fetch(new Request('https://www.webjornal.com/nada.php'), {}, {})).status, 404);
  assert.equal((await worker.fetch(new Request('https://webjornal.com/sobre'), {}, {})).headers.get('location'), 'https://www.webjornal.com/sobre');
  assert.equal(await (await worker.fetch(new Request(`https://www.webjornal.com/${INDEXNOW_KEY}.txt`), {}, {})).text(), INDEXNOW_KEY);
});
const ficha = (o = {}) => { const f = new FormData(); for (const [k, v] of Object.entries({ assunto: 'correcao', nome: 'Ana <b>', email: 'ana@exemplo.com.br', mensagem: 'O valor desta página parece errado.', aceite: 'sim', ...o })) f.set(k, v); return f; };
test('Contact : champs vérifiés, robots ignorés, origine contrôlée, protocole affiché', async () => {
  assert.equal(readForm(ficha()).message.subject, 'correcao'); assert.equal(readForm(ficha({ site: 'x' })).spam, true);
  for (const o of [{ assunto: 'x' }, { nome: '' }, { email: 'ana@' }, { mensagem: 'curta' }, { aceite: '' }]) assert.ok(readForm(ficha(o)).error);
  const sent = [], env = { CAIXA_TOKEN: 'segredo', CAIXA: { idFromName: n => n, get: () => ({ fetch: async (_, init) => { sent.push(JSON.parse(init.body)); return new Response('WJ-1'); } }) } };
  const post = (origin, body = ficha()) => worker.fetch(new Request('https://www.webjornal.com/contato', { method: 'POST', body, headers: { origin, 'cf-connecting-ip': '192.0.2.1' } }), env, {});
  assert.equal((await post('https://outro.exemplo')).status, 400); assert.equal(sent.length, 0);
  const ok = await post('https://www.webjornal.com'); assert.equal(ok.status, 200); assert.match(await ok.text(), /WJ-1/);
  assert.equal(sent.length, 1); assert.ok(!JSON.stringify(sent).includes('192.0.2.1'));
  assert.equal((await post('https://www.webjornal.com', ficha({ site: 'x' }))).status, 200); assert.equal(sent.length, 1);
});
const csv = (head, ...lines) => [head, ...lines].join('\n');
test('Comptes : consolidé, dernière version, échelle et durée d’exercice', () => {
  const head = 'CNPJ_CIA;DT_REFER;VERSAO;MOEDA;ESCALA_MOEDA;DT_INI_EXERC;DT_FIM_EXERC;CD_CONTA;DS_CONTA;VL_CONTA', bpp = 'CNPJ_CIA;DT_REFER;VERSAO;MOEDA;ESCALA_MOEDA;DT_FIM_EXERC;CD_CONTA;DS_CONTA;VL_CONTA';
  const l = (v, ini, code, name, value) => `1;2025-12-31;${v};REAL;MIL;${ini};2025-12-31;${code};${name};${value}`;
  const z = zip({ 'dfp_cia_aberta_DRE_con_2025.csv': csv(head, l(1, '2025-01-01', '3.01', 'Receita', 5), l(2, '2025-01-01', '3.01', 'Receita', 9), l(2, '2025-01-01', '3.11', 'Lucro/Prejuízo Consolidado do Período', -2), l(2, '2025-07-01', '3.01', 'Receita', 4)),
    'dfp_cia_aberta_DRE_ind_2025.csv': csv(head, l(2, '2025-01-01', '3.01', 'Receita', 1)), 'dfp_cia_aberta_BPP_con_2025.csv': csv(bpp, '1;2025-12-31;2;REAL;MIL;2025-12-31;2.03;Patrimônio Líquido Consolidado;7'), 'dfp_cia_aberta_BPP_ind_2025.csv': bpp });
  const a = readAccounts(z).get('1').get('2025-12-31');
  assert.deepEqual([a.revenue, a.profit, a.equity, a.scope], [9000, -2000, 7000, 'con']);
});
test('Référence et communiqués : aucune personne physique nommée, prévision à part, lien officiel exigé', () => {
  const f = (name, head, ...lines) => ({ [`fre_cia_aberta_${name}_2026.csv`]: csv('CNPJ_Companhia;Versao;' + head, ...lines) });
  const r = readReference(zip({ ...f('capital_social', 'Tipo_Capital;Quantidade_Acoes_Ordinarias;Quantidade_Acoes_Preferenciais;Quantidade_Total_Acoes', '1;1;Capital Integralizado;1;0;1', '1;2;Capital Integralizado;100;0;100'),
    ...f('distribuicao_capital', 'Quantidade_Acionistas_PF;Quantidade_Acionistas_PJ;Quantidade_Acionistas_Investidores_Institucionais;Percentual_Total_Acoes_Circulacao;Data_Ultima_Assembleia', '1;2;5000;2;1;100;2026-04-01'),
    ...f('posicao_acionaria', 'Acionista;Tipo_Pessoa_Acionista;ID_Acionista_Relacionado;Percentual_Total_Acoes_Circulacao;Percentual_Acao_Ordinaria_Circulacao;Percentual_Acao_Preferencial_Circulacao;Acionista_Controlador', '1;2;FULANO FICTÍCIO;PF;;30;30;0;S', '1;2;HOLDING FICTÍCIA S.A.;PJ;;20;20;0;N', '1;2;SÓCIO INDIRETO LTDA;PJ;9;50;50;0;N'),
    ...f('remuneracao_total_orgao', 'Data_Referencia;Data_Fim_Exercicio_Social;Orgao_Administracao;Total_Remuneracao_Orgao;Numero_Membros_Remunerados;Salario;Bonus;Participacao_Resultados;Baseada_Acoes', '1;2;2026-12-31;2025-12-31;Diretoria Estatutária;900;3;0;0;0;0', '1;2;2026-12-31;2026-12-31;Diretoria Estatutária;990;3;0;0;0;0'),
    ...f('administrador_declaracao_genero', 'Orgao_Administracao;Quantidade_Feminino;Quantidade_Masculino;Quantidade_Nao_Binario;Quantidade_Outros;Quantidade_Sem_Resposta', '1;2;Conselho de Administração - Efetivos;2;3;0;0;0') })).get('1');
  assert.ok(!JSON.stringify(r).includes('Fulano')); assert.deepEqual(r.holders.map(h => [h.name, h.total]), [['Pessoas físicas', 30], ['Holding Fictícia S.A.', 20]]);
  assert.equal(r.shares.total, 100); assert.equal(r.base.free, 0); assert.deepEqual(r.pay.map(p => [p.average, p.forecast]), [[300, false], [330, true]]); assert.equal(r.women.women, 2);
  const doc = (v, text, url) => `1;Fato Relevante;${text};2026-12-01;P${v};${v};${url}`;
  const n = readNews(zip({ 'ipe_cia_aberta_2026.csv': csv('CNPJ_Companhia;Categoria;Assunto;Data_Entrega;Protocolo_Entrega;Versao;Link_Download', doc(1, 'Oferta fictícia', 'https://www.rad.cvm.gov.br/1'), doc(2, 'Oferta fictícia', 'https://www.rad.cvm.gov.br/2'), doc(1, 'Outro assunto', 'javascript:x')) })).get('1');
  assert.deepEqual(n.map(x => x.url), ['https://www.rad.cvm.gov.br/2']);
});
test('Classements sans émetteur étranger, pages juridiques complètes, signalement limité aux changements', () => {
  const c = (i, name) => ({ id: 'e' + i, short: 'E' + i, name, tickers: ['TEST3'], groups: [{ month: '2026-11', body: 'Diretor', bought: i, sold: 0, ops: [] }], accounts: [], news: [], ref: null });
  const list = rankings([...Array.from({ length: 12 }, (_, i) => c(i + 1, 'EMPRESA S.A.')), c(99, 'ESTRANGEIRA N.V.')], '2026-11');
  assert.ok(list.some(r => r.id === 'diretores-que-mais-compram') && !JSON.stringify(list).includes('e99'));
  for (const id of ['termos-de-uso', 'privacidade', 'seus-direitos', 'cookies', 'aviso-legal', 'direito-de-resposta', 'correcoes', 'acessibilidade', 'seguranca']) assert.ok(LEGAL.some(p => p.id === id), id);
  assert.ok(!LEGAL.some(p => /[\w.]+@[\w.]+|\u2014/.test(JSON.stringify(p))));
  assert.deepEqual(changed({ '/a': '1', '/b': '1' }, { '/a': '1', '/b': '2', '/c': '3' }), ['/b', '/c']);
});

test('Imprensa : séries, couverture, CSV et données de période', () => {
  const g=(month,cnpj,bought,sold,sector=null)=>({month,cnpj,id:'e'+cnpj,short:'E'+cnpj,bought,sold,sector});
  const groups=[g('2026-10','1',100,20),g('2026-10','2',5,5),g('2026-11','1',10,20),g('2026-11','1',30,0),g('2026-11','2',0,50),g('2026-12','3',999,0)];
  const pages=researchPages({groups,month:'2026-11',delivered:'2026-12-10'});
  assert.equal(Object.keys(pages).length,7);
  assert.match(pages['/estudos/amplitude'],/1 companhias tiveram compras superiores às vendas, 1 tiveram vendas superiores às compras e 0 tiveram totais iguais/);
  const encoded=pages['/estudos/barometro'].match(/data:text\/csv;charset=utf-8,([^"]+)/)[1];
  const data=decodeURIComponent(encoded); assert.match(data,/"2026-11",40,70,2/); assert.ok(!data.includes('999'));
  assert.ok(pages['/estudos/setores'].includes('Sem classificação setorial'));
  assert.match(pressCsv([['=HYPERLINK("x")',-10]]),/^"'=HYPERLINK\(""x""\)",-10/);
  assert.match(pages['/imprensa'],/contato\?assunto=imprensa/);
});


test('Presse : outils, dates de référence distinctes et sélection sans mois partiel',()=>{
  const g=(month,cnpj,bought,sold,sector=null)=>({month,cnpj,id:'e'+cnpj,short:'E'+cnpj,bought,sold,sector});
  const groups=[g('2025-11','1',100,20),g('2026-10','1',1,5),g('2026-11','1',30,20),g('2026-11','1',10,0),g('2026-11','2',5,0),g('2026-12','3',999,0)];
  const p=researchPages({groups,month:'2026-11',delivered:'2026-12-10'}), explorer=p['/imprensa/explorador'], leads=p['/imprensa/pautas'];
  assert.match(explorer,/id="press-filters"/); assert.match(explorer,/data-month="2026-11"[^>]+data-bought="40"/); assert.doesNotMatch(explorer,/data-month="2026-12"/);
  assert.match(leads,/1 companhias com registros nos dois meses/); assert.match(leads,/Redação Webjornal/);
  assert.match(p['/estudos/barometro'],/datetime="2026-12-10"/); assert.match(p['/estudos/barometro'],/datePublished":"2026-12-31/); assert.match(p['/estudos/barometro'],/Primeira publicação:/);
  assert.match(p['/imprensa'],/imprensa\/explorador/);
});

test('Attribution et dates éditoriales : guides historiques et nouveaux articles', async()=>{
  const {guidePage}=await import('../webjornal/paginas.mjs');
  assert.equal(GUIDES.length,9);
  for(const g of GUIDES){
    const html=guidePage(g), schema=[...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)].map(m=>JSON.parse(m[1])).find(x=>x['@type']==='Article');
    assert.equal(schema.author.name,'Redação Webjornal');assert.equal(schema.author.url,'https://www.webjornal.com/sobre');
    assert.equal(schema.dateModified,'2026-12-31');assert.equal(schema.citation.length,g.sources.length);assert.match(html,/Versão editorial:/);
    if(g.firstSeen){assert.match(html,/desde pelo menos/);assert.equal(schema.datePublished,undefined);}
    else {assert.equal(schema.datePublished,'2026-12-31');assert.match(html,/Publicação:/);}
    assert.match(html,/imprensa\/explorador/);
  }
});
test('Presse : graphique exportable, données exactes et noms échappés',()=>{
  const groups=[{month:'2026-11',cnpj:'1',id:'e1',short:'X </script>',bought:10.12,sold:1.04,sector:null}];
  const html=researchPages({groups,month:'2026-11',delivered:'2026-12-10'})['/imprensa/pautas'];
  const m=html.match(/<script type="application\/json" id="press-chart-data">([^]*?)<\/script>/);
  assert.deepEqual(JSON.parse(m[1]),{month:'2026-11',rows:[['X </script>',10.12,1.04]]});assert.doesNotMatch(m[1],/<\/script>/);
  assert.match(html,/id="press-png"/);
});
