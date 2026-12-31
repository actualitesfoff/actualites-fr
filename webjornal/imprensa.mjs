// Estudos reproduzíveis para imprensa: somente dados agregados CVM já validados pelo gerador.
import { SITE, layout, cover, section, table, cards, balance } from './base.mjs';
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
export const download = (name, rows) => '<p><a class="botao" download="'+name+'.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeff'+csv(rows))+'">Baixar tabela CSV</a> · <a href="/dados.json">Base completa JSON</a> · <a href="/fontes-e-licencas">Licença ODbL</a></p>';
const methodology = '<p>Fonte: <a href="'+source+'">CVM, VLMO</a>, formulários públicos por companhia e grupo interno; compras e vendas de ações e units da própria companhia. Valores em reais, excluindo preços em verificação dos totais. As vendas incluem ofertas públicas. As retificações podem modificar os números históricos. Não há identificação individual nem inferência de intenção ou retorno. As operações nominais da SEC não são somadas.</p><p><a href="/metodologia">Método completo</a> · <a href="/correcoes">Correções</a> · <a href="/contato?assunto=imprensa">Solicitar informações à redação</a></p>';
const format = x => reais(x);
export const editorial = (month, delivered, published) => '<div class="press-byline"><p><strong>Redação Webjornal</strong> · <a href="/sobre">Equipe editorial e responsabilidades</a></p>'+ (published ? '<p>Primeira publicação: <time datetime="'+esc(published)+'">'+fullDay(published)+'</time> (UTC).</p>' : '') +'<p>Período de referência: <time datetime="'+esc(month)+'">'+monthYear(month)+'</time>.'+(delivered?' Última entrega CVM registrada para esse mês: <time datetime="'+esc(delivered)+'">'+fullDay(delivered)+'</time>.':' Data da última entrega não disponível.')+'</p><p class="nota">Análise automatizada a partir de dados oficiais. A data da fonte não é a data de publicação do texto.</p></div>';

const dataset = (path,title,description,from,to) => ({'@context':'https://schema.org','@type':'Dataset',name:title,description,url:SITE+path,temporalCoverage:from+'/'+to,license,isBasedOn:source,creator:{'@type':'Organization',name:'Webjornal',url:SITE+'/sobre'},datePublished:'2026-12-31',distribution:[{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:SITE+'/dados.json'}]});
const article = ({path,title,description,from,to,body,delivered}) => layout({path,title,description,hero:cover(esc(title),esc(description),'paulista'),crumbs:[['/estudos','Estudos']],data:[dataset(path,title,description,from,to)],body:section('',editorial(to,delivered,'2026-12-31'))+body+section('Metodologia e limites',methodology)+section('Explore os dados',cards([{url:'/estudos',name:'Todos os estudos'},{url:'/imprensa',name:'Sala de imprensa'},{url:'/mes/'+to,name:'Dados do mês de referência'}]))});
const studyCard = (url,name,text) => ({url,name,text});
const companyMonth = (rows, m) => [...group(rows,r=>r.cnpj).values()].map(l => {
  const {id,short,sector,cnpj}=l[0], {bought,sold}=agg(l);
  return {month:m,id,short,sector:sector?.name||'Sem classificação setorial',cnpj,bought:amount(bought),sold:amount(sold),net:amount(bought-sold)};
}).sort((a,b)=>Math.abs(b.net)-Math.abs(a.net)||a.id.localeCompare(b.id));
const csvHead=['mes','companhia','setor','compras_brl','vendas_brl','saldo_brl','fonte'];
const csvRow=r=>[r.month,r.short,r.sector,r.bought,r.sold,r.net,SITE+'/empresa/'+r.id];
export function pressTools({monthly,month,delivered}) {
  const observed=monthly.slice(-12).reverse(), rows=observed.flatMap(([m,l])=>companyMonth(l,m));
  const sectors=[...new Set(rows.map(r=>r.sector))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const opts=(values, label)=>values.map(v=>'<option value="'+esc(v)+'">'+esc(label(v))+'</option>').join('');
  const head=['Mês','Companhia','Setor','Compras (R$)','Vendas (R$)','Saldo (R$)'];
  const body='<div id="press-filters" hidden class="press-filters"><label for="press-month">Mês<select id="press-month"><option value="">Todos os meses</option>'+opts(observed.map(([m])=>m),monthYear)+'</select></label><label for="press-sector">Setor<select id="press-sector"><option value="">Todos os setores</option>'+opts(sectors,x=>x)+'</select></label><label for="press-search">Companhia<input type="search" id="press-search" placeholder="Nome da empresa"></label><label for="press-sort">Ordenar<select id="press-sort"><option value="volume">Maior saldo absoluto</option><option value="bought">Compras</option><option value="sold">Vendas</option><option value="net">Saldo comprador</option><option value="negative">Saldo vendedor</option></select></label></div>'
    +'<p id="press-count" role="status">'+num(rows.length)+' registros companhia-mês disponíveis.</p><p><a id="press-export" class="botao" download="webjornal-explorador.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeff'+csv([csvHead,...rows.map(csvRow)]))+'">Baixar resultados CSV</a></p>'
    +'<noscript><p>Sem JavaScript, a tabela e o CSV exibem todos os registros disponíveis.</p></noscript><div class="rolagem"><table id="press-table"><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr data-month="'+esc(r.month)+'" data-sector="'+esc(r.sector)+'" data-bought="'+r.bought+'" data-sold="'+r.sold+'" data-net="'+r.net+'"><td>'+r.month+'</td><td><a href="/empresa/'+esc(r.id)+'">'+esc(r.short)+'</a></td><td>'+esc(r.sector)+'</td><td>'+num(r.bought,2)+'</td><td>'+num(r.sold,2)+'</td><td>'+num(r.net,2)+'</td></tr>').join('')+'</tbody></table></div>';
  const explorer='/imprensa/explorador', current=companyMonth(monthly.at(-1)[1],month);
  const oldMonth=period(month,-12), old=monthly.find(([m])=>m===oldMonth);
  const prev=old?new Map(companyMonth(old[1],oldMonth).map(r=>[r.cnpj,r])):new Map();
  const matched=current.filter(r=>prev.has(r.cnpj));
  const total=(list,k)=>list.reduce((v,r)=>v+r[k],0), before=matched.map(r=>prev.get(r.cnpj));
  const compare=matched.length?'<p>'+num(matched.length)+' companhias com registros nos dois meses. Comparação descritiva de valores nominais, sem extrapolar para todo o mercado.</p>'+table(['Indicador',''+monthYear(oldMonth),monthYear(month)],['bought','sold'].map((k,i)=>[i?'Vendas':'Compras',reais(total(before,k)),reais(total(matched,k))]))+download('webjornal-amostra-pareada-'+month,[['mes','companhias','compras_brl','vendas_brl'],[oldMonth,matched.length,total(before,'bought'),total(before,'sold')],[month,matched.length,total(matched,'bought'),total(matched,'sold')]]):'<p>Não há comparação pareada disponível com o mesmo mês do ano anterior.</p>';
  const leads='/imprensa/pautas', top=current.slice(0,10);
  return {
    [explorer]:layout({path:explorer,title:'Explorador de negociações por companhia e mês',description:'Filtre dados CVM por empresa, setor e mês e exporte o resultado em CSV, sem cadastro.',hero:cover('Explorador de dados CVM','Encontre empresas, compare valores declarados e exporte sua seleção.','cidade'),crumbs:[['/imprensa','Sala de imprensa']],body:section('',editorial(month,delivered))+section('Pesquisar e exportar',body)+section('Como ler os resultados',methodology+'<p>Saldo = compras menos vendas elegíveis. Não há atribuição individual. Ausência de registro não é saldo zero. A tabela mostra até 12 meses observados; o arquivo completo está em <a href="/dados.json">JSON</a>.</p>')}),
    [leads]:layout({path:leads,title:'Pautas de dados: compras e vendas de insiders',description:'Apure tendências e operações declaradas por companhias com comparações verificáveis e links às fontes.',hero:cover('Pautas para jornalistas','Recortes reproduzíveis para investigar o mercado brasileiro.','paulista'),crumbs:[['/imprensa','Sala de imprensa']],body:section('',editorial(month,delivered))+section('Maiores saldos absolutos do mês', '<p><button id="press-png" class="botao" type="button" hidden>Baixar gráfico PNG</button></p><script type="application/json" id="press-chart-data">'+JSON.stringify({month,rows:top.map(r=>[r.short,r.bought,r.sold])}).replace(/</g,'\\u003c')+'</script>'+balance(top.map(r=>({label:r.short,url:'/empresa/'+r.id,bought:r.bought,sold:r.sold})))+download('webjornal-pautas-'+month,[csvHead,...top.map(csvRow)])+'<p>Os dez maiores saldos absolutos são um critério de seleção para apuração, não uma indicação de compra ou venda. Consulte as declarações e a empresa antes de publicar.</p>')+section('O que mudou frente ao mesmo mês do ano anterior?',compare)+section('Perguntas para verificar antes de publicar','<ul><li>O valor foi retificado ou inclui uma oferta pública?</li><li>Qual órgão interno declarou a negociação?</li><li>Qual é a cobertura do período e quais valores estão em verificação?</li><li>Há comunicado oficial da companhia que contextualize a operação?</li></ul><p><a class="botao" href="/imprensa/explorador">Investigar e baixar dados</a></p>')+section('Método e fontes',methodology)})
  };
}
export function researchPages({groups,month,delivered}) {
  const available=groups.filter(g=>g.month<=month), monthly=[...group(available,g=>g.month)].sort(([a],[b])=>a.localeCompare(b));
  const start=period(month,-23), window=monthly.filter(([m])=>m>=start);
  const recentFrom=period(month,-11), recent=available.filter(g=>g.month>=recentFrom);
  const latest=monthly.at(-1), current=breadth(latest[1]);
  const cardsList=[studyCard('/estudos/concentracao','Concentração das compras e vendas','Participação das cinco maiores companhias nos valores declarados.')];
  const pages=pressTools({monthly,month,delivered});
  if(window.length>=2) {
    const rows=window.map(([m,l])=>({month:m,...breadth(l)}));
    const title='Barômetro de negociações de insiders: série mensal';
    const description='Em '+monthYear(month)+', '+num(current.companies)+' companhias registraram '+reais(current.bought)+' em compras e '+reais(current.sold)+' em vendas. Veja os '+rows.length+' meses observados da série.';
    const path='/estudos/barometro';
    pages[path]=article({path,title,description,from:rows[0].month,to:month,delivered,body:section('Série mensal: compras, vendas e cobertura',table(['Mês','Compras','Vendas','Companhias'],rows.slice().reverse().map(r=>['<a href="/mes/'+r.month+'">'+monthYear(r.month)+'</a>',format(r.bought),format(r.sold),num(r.companies)]))+download('webjornal-barometro',[['mes','compras_brl','vendas_brl','companhias'],...rows.map(r=>[r.month,r.bought,r.sold,r.companies])]))+section('Como interpretar a série','<p>A comparação usa a cobertura disponível de cada mês, não uma amostra fixa. Um mês ausente não é zero; diferenças de cobertura e retificações podem afetar a leitura. O total em reais é nominal, sem ajuste de inflação.</p>')});
    cardsList.push(studyCard(path,title,'Histórico de até 24 meses, com volume e cobertura.'));
  }
  if(recent.length) {
    const rows=[...group(recent,g=>g.sector?.id||'sem-setor')].map(([id,l])=>({id,label:l[0].sector?.name||'Sem classificação setorial',...agg(l)})).sort((a,b)=>b.bought+b.sold-a.bought-a.sold||a.id.localeCompare(b.id));
    const t=agg(recent), title='Negociações de insiders por setor: 12 meses', path='/estudos/setores';
    const description='De '+monthYear(recentFrom)+' a '+monthYear(month)+', a base reúne '+num(t.companies)+' companhias com '+reais(t.bought)+' em compras e '+reais(t.sold)+' em vendas, incluindo registros sem setor classificado.';
    const share=(v,total)=>total?pct(v/total*100):'—';
    pages[path]=article({path,title,description,from:recentFrom,to:month,delivered,body:section('Volume e participação por setor',table(['Setor','Companhias','Compras','% compras','Vendas','% vendas'],rows.map(r=>[r.id==='sem-setor'?esc(r.label):'<a href="/setor/'+r.id+'">'+esc(r.label)+'</a>',num(r.companies),reais(r.bought),share(r.bought,t.bought),reais(r.sold),share(r.sold,t.sold)]))+download('webjornal-setores-'+month,[['setor','companhias','compras_brl','vendas_brl'],...rows.map(r=>[r.label,r.companies,r.bought,r.sold])]))+section('Limites da comparação','<p>Usamos o cadastro setorial disponível no momento da coleta, aplicado a todo o período. Uma mudança de setor pode alterar os totais históricos. O volume de um setor não mede o seu desempenho na bolsa.</p>')});
    cardsList.push(studyCard(path,title,'Comparação do volume declarado por setor, incluindo a categoria desconhecida.'));
  }
  if(window.length>=2) {
    const rows=window.map(([m,l])=>({month:m,...breadth(l)})), title='Amplitude das compras e vendas de insiders por companhia', path='/estudos/amplitude';
    const description='Em '+monthYear(month)+', '+num(current.buyNet)+' companhias tiveram compras superiores às vendas, '+num(current.sellNet)+' tiveram vendas superiores às compras e '+num(current.equal)+' tiveram totais iguais.';
    pages[path]=article({path,title,description,from:rows[0].month,to:month,delivered,body:section('Companhias com saldo positivo, negativo e igual',table(['Mês','Compras > vendas','Vendas > compras','Iguais','Total','% saldo comprador'],rows.slice().reverse().map(r=>['<a href="/mes/'+r.month+'">'+monthYear(r.month)+'</a>',num(r.buyNet),num(r.sellNet),num(r.equal),num(r.companies),pct(r.buyNet/r.companies*100)]))+download('webjornal-amplitude',[['mes','saldo_comprador','saldo_vendedor','totais_iguais','companhias'],...rows.map(r=>[r.month,r.buyNet,r.sellNet,r.equal,r.companies])]))+section('Por que contar companhias?','<p>Uma operação muito grande pode dominar o volume financeiro. A amplitude dá o mesmo peso a cada companhia com registros no mês, mostrando uma dimensão diferente. Totais iguais incluem valores indisponíveis ou excluídos; não significam necessariamente ausência de negociações.</p>')});
    cardsList.push(studyCard(path,title,'Número de companhias por sinal do saldo, independentemente do tamanho.'));
  }
  pages['/estudos']=layout({path:'/estudos',title:'Estudos sobre negociações de insiders',description:'Estudos quantitativos e tabelas reproduzíveis da bolsa brasileira a partir dos dados públicos da CVM.',hero:cover('Estudos e dados da bolsa brasileira','Análises comparativas com metodologia, período e base de dados reutilizável.','cidade'),body:section('',editorial(month,delivered))+section('Estudos disponíveis',cards(cardsList))+section('Fonte e metodologia',methodology)});
  pages['/imprensa']=layout({path:'/imprensa',title:'Sala de imprensa: dados e estudos do Webjornal',description:'Recursos gratuitos para jornalistas: estudos de dados públicos da CVM, tabelas, metodologia, contato e correções.',hero:cover('Sala de imprensa','Dados verificáveis sobre negociações declaradas por insiders de companhias brasileiras.','cidade'),body:section('',editorial(month,delivered))+section('Ferramentas da redação',cards([{url:'/imprensa/explorador',name:'Explorador de dados',text:'Filtros por empresa, mês e setor. CSV dos resultados.'},{url:'/imprensa/pautas',name:'Pautas de dados',text:'Gráficos, comparação anual e perguntas para apuração.'}]))+section('Dados para a sua pauta','<p>'+esc(monthYear(month))+': <strong>'+num(current.companies)+' companhias</strong>, '+reais(current.bought)+' em compras e '+reais(current.sold)+' em vendas. '+(delivered?'Última entrega registrada para esse mês: '+fullDay(delivered)+'.':'')+'</p>'+cards(cardsList))+section('Guias de apuração',cards([{url:'/guia/como-apurar-dados-cvm',name:'Como apurar negociações na CVM'},{url:'/guia/como-comparar-insiders-mes',name:'Comparar meses sem distorcer a cobertura'},{url:'/guia/como-citar-dados-webjornal',name:'Como citar dados e gráficos'}]))+section('Materiais reutilizáveis','<p><a class="botao" href="/dados.json">Baixar base derivada JSON</a> As tabelas dos estudos e do explorador podem ser baixadas em CSV. Os valores podem ser reproduzidos a partir da base, sob licença <a href="'+license+'">ODbL 1.0</a>.</p><p>Ao citar, indique Webjornal, CVM, o período e o endereço do estudo. Não atribua a um indivíduo uma negociação informada apenas por grupo.</p>')+section('Contato editorial','<p>Envie seu pedido pelo <a href="/contato?assunto=imprensa">formulário (assunto Imprensa)</a>, indicando veículo, prazo, tema e dados desejados. Não enviamos recomendações de investimento.</p><p><a href="/sobre">Equipe e editora</a> · <a href="/politica-editorial">Política editorial</a> · <a href="/correcoes">Correções</a></p>')+section('Metodologia e limites',methodology)});
  return pages;
}


