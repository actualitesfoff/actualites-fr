// Páginas estáticas do Webjornal (português do Brasil).
import { of, slug, subject } from './nomes.mjs';

export const SITE = 'https://webjornal.com';
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const num = (v, d = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const monthName = m => MONTHS[Number(m.slice(5)) - 1];
const day = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const fullDay = d => day(d) + '/' + d.slice(0, 4);
export function money(v) {
  for (const [unit, one, many] of [[1e9, 'bilhão', 'bilhões'], [1e6, 'milhão', 'milhões']]) {
    if (v >= unit * 0.99995) return `${num(v / unit, 1)} ${Number((v / unit).toFixed(1)) < 2 ? one : many}`;
  }
  return v >= 1000 ? num(v / 1000) + ' mil' : num(v, 2);
}
const reais = v => 'R$\u00a0' + money(v);
const json = v => JSON.stringify(v).replace(/</g, '\\u003c');

function layout({ path, title, description, body, top = '' }) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:locale" content="pt_BR">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23ffd21f'/%3E%3Cpath d='M5 9l5 15 6-12 6 12 5-15' fill='none' stroke='%2310183f' stroke-width='4'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/estilo.css"></head><body>
<div class="top band"><div class="in"><header><a class="logo" href="/">webjornal</a><nav><a href="/#nomes">Com nome</a><a href="/#ranking">Ranking do mês</a><a href="/sobre">Sobre</a></nav></header>${top}</div></div>
<main>${body}</main>
<footer class="band"><div class="in"><p><b>webjornal</b></p><p>Fontes: <a href="https://dados.cvm.gov.br/dataset/cia_aberta-doc-vlmo">CVM, Valores Mobiliários Negociados e Detidos</a> (licença <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>, seleção e cálculos do Webjornal, <a href="/dados.json">base derivada sob a mesma licença</a>) e SEC EDGAR, formulários 4. Isto não é recomendação de investimento.</p><p><a href="/sobre">Quem publica, método, correções e privacidade</a></p></div></footer></body></html>`;
}

const amount = t => t.value === null ? 'valor em verificação'
  : t.currency ? (t.currency === 'USD' ? 'US$' : 'R$') + '\u00a0' + money(t.value) : money(t.value) + '*';
function tradeList(trades) {
  const star = trades.some(t => t.value !== null && !t.currency);
  return `<ul class="trades">${trades.map(t => {
    const when = t.from === t.to ? `em ${day(t.to)}` : `de ${day(t.from)} a ${day(t.to)}`;
    const extra = [t.trades > 1 && `${t.trades} negócios`, t.plan && 'plano programado', t.indirect && 'participação indireta', t.corrected && 'declaração retificada'].filter(Boolean);
    return `<li><span class="k ${t.sens > 0 ? 'b' : 'v'}">${t.sens > 0 ? 'Compra' : 'Venda'}</span><div><strong>${esc(t.owner)}</strong>, ${esc(t.company)}<small>${esc(t.role.charAt(0).toUpperCase() + t.role.slice(1))}. ${num(t.shares)} títulos ${when}${extra.length ? ', ' + extra.join(', ') : ''}. <a href="${esc(t.url)}">Declaração de ${day(t.filed)}</a></small></div><span class="amt">${amount(t)}</span></li>`;
  }).join('')}</ul>${star ? '<p class="note">* O formulário não indica a moeda do valor.</p>' : ''}`;
}

const bars = (list, max, cls) => list.map(g => `<div class="bar ${cls}"><span>${esc(g.short)}</span><i class="w${Math.max(1, Math.round(Math.abs(g.net) / max * 100))}"></i><span>${num(Math.abs(g.net) / 1e6, 1)}</span></div>`).join('');

export function home({ month, groups, quiet = [], trades, updated, delivered }) {
  const ranked = [...groups].sort((a, b) => b.net - a.net);
  const buyers = ranked.filter(g => g.net > 0).slice(0, 5), sellers = ranked.filter(g => g.net < 0).reverse().slice(0, 5);
  const max = Math.max(...[...buyers, ...sellers].map(g => Math.abs(g.net)), 1);
  const [b, s] = [buyers[0], sellers[0]], name = monthName(month);
  const title = b ? `${subject(b.body, b.short).text} compraram ${reais(b.bought)} em ações em ${name}` : `Quem comprou e quem vendeu ações em ${name}`;
  const top = `<div class="lead"><div><h1>${esc(title)}</h1><p>${b ? 'Foi o maior saldo de compras do mês entre os grupos internos das companhias abertas.' : ''}${s ? ` Na outra ponta, ${esc(subject(s.body, s.short).text.replace(/^./, c => c.toLowerCase()))} venderam ${reais(s.sold)}.` : ''}</p><p class="note">Formulários entregues à CVM até ${fullDay(delivered)}. O documento informa o grupo, não o nome da pessoa.</p></div><div class="chart"><b>Quem mais comprou, em R$ milhões</b><div>${bars(buyers, max, '')}</div><b>Quem mais vendeu, em R$ milhões</b><div>${bars(sellers, max, 's')}</div><p class="note">Saldo de compras e vendas, por grupo interno, em ${name}.</p></div></div>`;
  const rows = groups.map(g => ({ n: g.short, l: g.name, o: g.body, u: slug(g.short), s: Math.round(g.net), c: g.ops.length, z: g.ops.some(o => o.suspect || !o.value) }))
    .sort((x, y) => Math.abs(y.s) - Math.abs(x.s));
  const total = k => groups.reduce((t, g) => t + g[k], 0);
  const line = g => `<li><a href="/empresa/${g.u}"><strong>${esc(g.n)}</strong></a> <span class="amt">${g.s > 0 ? 'Comprou' : g.s < 0 ? 'Vendeu' : 'Saldo'} ${reais(Math.abs(g.s))}</span></li>`;
  const body = `<section class="band" id="nomes"><div class="in"><h2>Quem comprou e quem vendeu, com nome</h2><p>Diretores e conselheiros de empresas brasileiras listadas nos Estados Unidos declaram cada negócio à SEC, em regra em até dois dias úteis.</p>${trades.length ? tradeList(trades) : '<p>Nenhuma declaração nos últimos 30 dias.</p>'}</div></section>
<section class="band zone" id="ranking"><div class="in"><h2>Ranking de ${name}, empresa por empresa</h2><p>${new Set(groups.map(g => g.cnpj)).size} companhias com negócios declarados: ${reais(total('bought'))} em compras e ${reais(total('sold'))} em vendas.</p><div class="tools"><input id="q" type="search" placeholder="Buscar empresa" aria-label="Buscar empresa"><button data-f="0" aria-pressed="true">Todos</button><button data-f="1" aria-pressed="false">Compraram</button><button data-f="-1" aria-pressed="false">Venderam</button></div><div id="rk" aria-live="polite"><ul>${rows.map(line).join('')}</ul></div><button id="more" hidden>Mostrar todos</button></div></section>
<script type="application/json" id="d">${json([...rows, ...quiet.map(q => ({ n: q.short, l: q.name, u: slug(q.short), s: 0, c: 0 }))])}</script><script src="/ranking.js"></script>`;
  return layout({ path: '/', title: `${title} | Webjornal`, description: `Quem compra e quem vende ações por dentro das empresas brasileiras: ranking de ${name} e declarações com nome. Atualizado em ${fullDay(updated)}.`, body, top });
}

export const rankingScript = `{
const D=JSON.parse(document.getElementById('d').textContent),$=i=>document.getElementById(i),E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),N=(v,d)=>v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=v=>v>=999950?N(v/1e6,1)+(+(v/1e6).toFixed(1)<2?' milhão':' milhões'):v>=1000?N(v/1000,0)+' mil':N(v,2),nz=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();
let f=0,all=false;
const draw=()=>{const q=nz($('q').value.trim()),l=D.filter(a=>(q||a.c)&&(!f||Math.sign(a.s)===f)&&nz(a.n+' '+a.l).includes(q)),v=all||q?l:l.slice(0,12);
$('rk').innerHTML=v.map(a=>!a.c?'<a class="row" href="/empresa/'+a.u+'"><strong>'+E(a.n)+'</strong><small>Nenhum negócio declarado neste mês. Ver os meses anteriores</small></a>':'<a class="row" href="/empresa/'+a.u+'"><strong>'+E(a.n)+'</strong><span class="amt '+(a.s>0?'b':a.s<0?'v':'')+'">'+(a.s>0?'Comprou':a.s<0?'Vendeu':'Saldo')+' R$ '+money(Math.abs(a.s))+'</span><small>'+E(a.o)+', '+a.c+(a.c>1?' operações':' operação')+(a.z?', valor em parte não informado ou em verificação':'')+'</small></a>').join('')||'<p>Nenhuma empresa encontrada.</p>';$('more').hidden=v.length===l.length};
$('q').addEventListener('input',draw);$('more').addEventListener('click',()=>{all=true;draw()});
for(const b of document.querySelectorAll('[data-f]'))b.addEventListener('click',()=>{f=+b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});draw()}`;

export function companyPage({ short, name, cnpj, groups, form, trades }) {
  const months = [...groups].sort((a, b) => b.month.localeCompare(a.month) || Math.abs(b.net) - Math.abs(a.net));
  const last = months[0].month, ops = months.filter(g => g.month === last).flatMap(g => g.ops.map(o => ({ ...o, body: g.body })));
  const label = m => `${monthName(m)} de ${m.slice(0, 4)}`;
  const title = `Quem compra e quem vende ações ${of(short)} por dentro`;
  const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const body = `<section class="band"><div class="in"><h1>${esc(title)}</h1><p>${esc(name)}, CNPJ ${esc(cnpj)}. Compras e vendas de ações da própria companhia, declaradas à CVM por grupo interno.</p>
${trades.length ? `<h2>Declarações com nome, nos Estados Unidos</h2>${tradeList(trades)}` : ''}</div></section>
<section class="band zone"><div class="in"><h2>Mês a mês</h2>${table(['Mês', 'Grupo', 'Compras', 'Vendas'], months.map(g => [label(g.month), esc(g.body), g.bought ? reais(g.bought) : '0', g.sold ? reais(g.sold) : '0']))}</div></section>
<section class="band"><div class="in"><h2>Operações de ${label(last)}</h2>${table(['Data', 'Tipo', 'Grupo', 'Quantidade', 'Preço (R$)'], ops.map(o => [day(o.date), `<span class="${o.sens > 0 ? 'b' : 'v'}">${o.sens > 0 ? 'Compra' : 'Venda'}</span>`, esc(o.body), num(o.quantity), o.price ? num(o.price, 2) + (o.suspect ? ' (em verificação)' : '') : 'não informado']))}
${form?.url ? `<p class="note"><a href="${esc(form.url)}">Formulário na CVM</a>, entregue em ${fullDay(form.delivered)}.</p>` : ''}<p><a href="/#ranking">Voltar ao ranking</a></p></div></section>`;
  return layout({ path: '/empresa/' + slug(short), title: `Ações ${of(short)}: compras e vendas de controladores e diretores | Webjornal`, description: `Compras e vendas de ações ${of(short)} declaradas à CVM por controladores, conselheiros e diretores, mês a mês.`, body });
}

export function about(updated) {
  const body = `<section class="band"><div class="in"><h1>Sobre o Webjornal</h1><p>O Webjornal mostra quem compra e quem vende ações por dentro das empresas brasileiras, a partir de documentos oficiais. Última atualização dos dados: ${fullDay(updated)}.</p><div class="how">
<div><h3>Duas fontes oficiais</h3><p>A CVM cobre as companhias abertas do Brasil, uma vez por mês e por grupo interno. A SEC cobre as empresas listadas nos Estados Unidos, com nome e cargo.</p></div>
<div><h3>O que entra no ranking</h3><p>Compras e vendas de ações e units da própria companhia. Ficam fora os planos de remuneração, empréstimos, derivativos e doações. Usamos a última versão de cada formulário. Um preço muito distante dos demais fica em verificação e fora dos totais.</p></div>
<div><h3>O que o dado não diz</h3><p>Uma venda pode pagar impostos ou diversificar o patrimônio. Um grupo de controle também pode negociar entre seus próprios membros. Nada aqui é recomendação de investimento.</p></div>
<div><h3>Quem publica</h3><p>DeepSci Labs LLC, empresa registrada em Wyoming, Estados Unidos. As páginas são geradas automaticamente a partir dos documentos. O Webjornal não tem vínculo com a CVM, a B3 ou a SEC.</p></div>
<div><h3>Correções</h3><p>Encontrou um erro, ou é a pessoa citada em uma declaração? Escreva pelo <a href="https://deepscilabs.com/">formulário da DeepSci Labs</a> com o link da página. O documento oficial sempre prevalece.</p></div>
<div><h3>Privacidade</h3><p>O site não usa cookies, cadastro nem publicidade. Os nomes publicados vêm de declarações públicas obrigatórias, limitados ao nome, ao cargo e à operação. A Cloudflare hospeda o site e trata os dados técnicos de acesso.</p></div></div></div></section>`;
  return layout({ path: '/sobre', title: 'Sobre, método e privacidade | Webjornal', description: 'Quem publica o Webjornal, de onde vêm os dados, como são calculados e como pedir uma correção.', body });
}
