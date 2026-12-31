// Estudos reproduzíveis para imprensa: somente dados agregados CVM já validados pelo gerador.
import { SITE, layout, cover, section, table, cards } from './base.mjs';
import { esc, num, reais, monthYear, pct, fullDay } from './formatos.mjs';

const source = 'https://dados.cvm.gov.br/dataset/cia_aberta-doc-vlmo';
const license = 'https://opendatacommons.org/licenses/odbl/1-0/';
const sum = (rows, key) => rows.reduce((a, r) => a + r[key], 0);
const amount = n => Number(n.toFixed(2));
const period = (month, offset) => new Date(Date.UTC(+month.slice(0,4), +month.slice(5,7)-1+offset, 1)).toISOString().slice(0,7);
const group = (rows, key) => {
  const m = new Map();
  for (const r of rows) { const k = key(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return m;
};
const agg = rows => {
  const bought = sum(rows, 'bought'), sold = sum(rows, 'sold');
  return { bought, sold, companies: new Set(rows.map(r=>r.cnpj)).size };
};
const byCompany = rows => [...group(rows, r=>r.cnpj).values()].map(l => ({ id:l[0].id, short:l[0].short, ...agg(l) }));
const breadth = rows => {
  const companies=byCompany(rows);
  return { ...agg(rows), buyNet:companies.filter(c=>c.bought>c.sold).length, sellNet:companies.filter(c=>c.sold>c.bought).length, equal:companies.filter(c=>c.sold===c.bought).length };
};
// Text cells escape CSV formula injection. The numbers are normalized to BRL, not rounded presentation strings.
export const csv = rows => rows.map(row=>row.map(v=>{
  if(typeof v==='number') return String(amount(v));
  const s=String(v??''); return '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : '') + s.replace(/"/g,'""') + '"';
}).join(',')).join('\r\n')+'\r\n';
const download = (name, rows) => '<p><a class="botao" download="'+name+'.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeff'+csv(rows))+'">Baixar tabela CSV</a> · <a href="/dados.json">Base completa JSON</a> · <a href="/fontes-e-licencas">Licença ODbL</a></p>';
const methodology = '<p>Fonte: <a href="'+source+'">CVM, VLMO</a>, formulários públicos por companhia e grupo interno; compras e vendas de ações e units da própria companhia. Valores em reais, excluindo preços em verificação dos totais. As vendas incluem ofertas públicas. As retificações podem modificar os números históricos. Não há identificação individual nem inferência de intenção ou retorno. As operações nominais da SEC não são somadas.</p><p><a href="/metodologia">Método completo</a> · <a href="/correcoes">Correções</a> · <a href="/contato?assunto=imprensa">Solicitar informações à redação</a></p>';
const format = x => reais(x);
const dataset = (path,title,description,from,to) => ({'@context':'https://schema.org','@type':'Dataset',name:title,description,url:SITE+path,temporalCoverage:from+'/'+to,license,isBasedOn:source,creator:{'@type':'Organization',name:'Webjornal',url:SITE+'/sobre'},distribution:[{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:SITE+'/dados.json'}]});
const article = ({path,title,description,from,to,body}) => layout({path,title,description,hero:cover(esc(title),esc(description),'paulista'),crumbs:[['/estudos','Estudos']],data:[dataset(path,title,description,from,to)],body:body+section('Metodologia e limites',methodology)+section('Explore os dados',cards([{url:'/estudos',name:'Todos os estudos'},{url:'/imprensa',name:'Sala de imprensa'},{url:'/mes/'+to,name:'Dados do mês de referência'}]))});
const studyCard = (url,name,text) => ({url,name,text});
export function researchPages({groups,month,delivered}) {
  const available=groups.filter(g=>g.month<=month), monthly=[...group(available,g=>g.month)].sort(([a],[b])=>a.localeCompare(b));
  const start=period(month,-23), window=monthly.filter(([m])=>m>=start);
  const recentFrom=period(month,-11), recent=available.filter(g=>g.month>=recentFrom);
  const latest=monthly.at(-1), current=breadth(latest[1]);
  const cardsList=[studyCard('/estudos/concentracao','Concentração das compras e vendas','Participação das cinco maiores companhias nos valores declarados.')];
  const pages={};
  if(window.length>=2) {
    const rows=window.map(([m,l])=>({month:m,...breadth(l)}));
    const title='Barômetro de negociações de insiders: série mensal';
    const description='Em '+monthYear(month)+', '+num(current.companies)+' companhias registraram '+reais(current.bought)+' em compras e '+reais(current.sold)+' em vendas. Veja os '+rows.length+' meses observados da série.';
    const path='/estudos/barometro';
    pages[path]=article({path,title,description,from:rows[0].month,to:month,body:section('Série mensal: compras, vendas e cobertura',table(['Mês','Compras','Vendas','Companhias'],rows.slice().reverse().map(r=>['<a href="/mes/'+r.month+'">'+monthYear(r.month)+'</a>',format(r.bought),format(r.sold),num(r.companies)]))+download('webjornal-barometro',[['mes','compras_brl','vendas_brl','companhias'],...rows.map(r=>[r.month,r.bought,r.sold,r.companies])]))+section('Como interpretar a série','<p>A comparação usa a cobertura disponível de cada mês, não uma amostra fixa. Um mês ausente não é zero; diferenças de cobertura e retificações podem afetar a leitura. O total em reais é nominal, sem ajuste de inflação.</p>')});
    cardsList.push(studyCard(path,title,'Histórico de até 24 meses, com volume e cobertura.'));
  }
  if(recent.length) {
    const rows=[...group(recent,g=>g.sector?.id||'sem-setor')].map(([id,l])=>({id,label:l[0].sector?.name||'Sem classificação setorial',...agg(l)})).sort((a,b)=>b.bought+b.sold-a.bought-a.sold||a.id.localeCompare(b.id));
    const t=agg(recent), title='Negociações de insiders por setor: 12 meses', path='/estudos/setores';
    const description='De '+monthYear(recentFrom)+' a '+monthYear(month)+', a base reúne '+num(t.companies)+' companhias com '+reais(t.bought)+' em compras e '+reais(t.sold)+' em vendas, incluindo registros sem setor classificado.';
    const share=(v,total)=>total?pct(v/total*100):'—';
    pages[path]=article({path,title,description,from:recentFrom,to:month,body:section('Volume e participação por setor',table(['Setor','Companhias','Compras','% compras','Vendas','% vendas'],rows.map(r=>[r.id==='sem-setor'?esc(r.label):'<a href="/setor/'+r.id+'">'+esc(r.label)+'</a>',num(r.companies),reais(r.bought),share(r.bought,t.bought),reais(r.sold),share(r.sold,t.sold)]))+download('webjornal-setores-'+month,[['setor','companhias','compras_brl','vendas_brl'],...rows.map(r=>[r.label,r.companies,r.bought,r.sold])]))+section('Limites da comparação','<p>Usamos o cadastro setorial disponível no momento da coleta, aplicado a todo o período. Uma mudança de setor pode alterar os totais históricos. O volume de um setor não mede o seu desempenho na bolsa.</p>')});
    cardsList.push(studyCard(path,title,'Comparação do volume declarado por setor, incluindo a categoria desconhecida.'));
  }
  if(window.length>=2) {
    const rows=window.map(([m,l])=>({month:m,...breadth(l)})), title='Amplitude das compras e vendas de insiders por companhia', path='/estudos/amplitude';
    const description='Em '+monthYear(month)+', '+num(current.buyNet)+' companhias tiveram compras superiores às vendas, '+num(current.sellNet)+' tiveram vendas superiores às compras e '+num(current.equal)+' tiveram totais iguais.';
    pages[path]=article({path,title,description,from:rows[0].month,to:month,body:section('Companhias com saldo positivo, negativo e igual',table(['Mês','Compras > vendas','Vendas > compras','Iguais','Total','% saldo comprador'],rows.slice().reverse().map(r=>['<a href="/mes/'+r.month+'">'+monthYear(r.month)+'</a>',num(r.buyNet),num(r.sellNet),num(r.equal),num(r.companies),pct(r.buyNet/r.companies*100)]))+download('webjornal-amplitude',[['mes','saldo_comprador','saldo_vendedor','totais_iguais','companhias'],...rows.map(r=>[r.month,r.buyNet,r.sellNet,r.equal,r.companies])]))+section('Por que contar companhias?','<p>Uma operação muito grande pode dominar o volume financeiro. A amplitude dá o mesmo peso a cada companhia com registros no mês, mostrando uma dimensão diferente. Totais iguais incluem valores indisponíveis ou excluídos; não significam necessariamente ausência de negociações.</p>')});
    cardsList.push(studyCard(path,title,'Número de companhias por sinal do saldo, independentemente do tamanho.'));
  }
  pages['/estudos']=layout({path:'/estudos',title:'Estudos sobre negociações de insiders',description:'Estudos quantitativos e tabelas reproduzíveis da bolsa brasileira a partir dos dados públicos da CVM.',hero:cover('Estudos e dados da bolsa brasileira','Análises comparativas com metodologia, período e base de dados reutilizável.','cidade'),body:section('Estudos disponíveis',cards(cardsList))+section('Fonte e metodologia',methodology)});
  pages['/imprensa']=layout({path:'/imprensa',title:'Sala de imprensa: dados e estudos do Webjornal',description:'Recursos gratuitos para jornalistas: estudos de dados públicos da CVM, tabelas, metodologia, contato e correções.',hero:cover('Sala de imprensa','Dados verificáveis sobre negociações declaradas por insiders de companhias brasileiras.','cidade'),body:section('Dados para a sua pauta','<p>'+esc(monthYear(month))+': <strong>'+num(current.companies)+' companhias</strong>, '+reais(current.bought)+' em compras e '+reais(current.sold)+' em vendas. '+(delivered?'Última entrega registrada para esse mês: '+fullDay(delivered)+'.':'')+'</p>'+cards(cardsList))+section('Materiais reutilizáveis','<p><a class="botao" href="/dados.json">Baixar base derivada JSON</a> Cada estudo comparativo oferece tabela CSV. Os valores podem ser reproduzidos a partir da base, sob licença <a href="'+license+'">ODbL 1.0</a>.</p><p>Ao citar, indique Webjornal, CVM, o período e o endereço do estudo. Não atribua a um indivíduo uma negociação informada apenas por grupo.</p>')+section('Contato editorial','<p>Envie seu pedido pelo <a href="/contato?assunto=imprensa">formulário (assunto Imprensa)</a>, indicando veículo, prazo, tema e dados desejados. Não enviamos recomendações de investimento.</p><p><a href="/sobre">Equipe e editora</a> · <a href="/politica-editorial">Política editorial</a> · <a href="/correcoes">Correções</a></p>')+section('Metodologia e limites',methodology)});
  return pages;
}
