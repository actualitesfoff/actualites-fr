import { editorial, download } from './imprensa.mjs';
// Pages statiques du Webjornal (portugais du Brésil).
import { GUIDES } from './guias.mjs';
import { icon, wave } from './icones.mjs';
import { SITE, balance, cards, cover, layout, netCell, section, table, tradeList } from './base.mjs';
import { capital, day, esc, fullDay, json, lower, money, monthName, monthYear, num, reais } from './formatos.mjs';
import { of, slug, subject } from './nomes.mjs';
import { artigo, faq, has, newsList, reading, stockTable, tabs } from './dossie.mjs';
import { pct } from './formatos.mjs';

export { SITE } from './base.mjs';
export { esc, money, monthName, num } from './formatos.mjs';

export const BODIES = {
  Controlador: ['controladores', 'Controladores', 'Acionistas que comandam a companhia e pessoas ligadas a eles.'],
  'Conselho de Administração': ['conselheiros', 'Conselheiros', 'Membros do conselho de administração e pessoas ligadas a eles.'],
  Diretor: ['diretores', 'Diretores', 'Membros da diretoria e pessoas ligadas a eles.'],
};
const plural = body => BODIES[body]?.[1] || (body === 'Conselho Fiscal' ? 'Conselho fiscal' : body === 'Órgão Estatutário' ? 'Outros órgãos estatutários' : body);
const total = (list, k) => list.reduce((t, g) => t + g[k], 0);
const sum = list => ({ bought: total(list, 'bought'), sold: total(list, 'sold'), net: total(list, 'net'), count: list.reduce((t, g) => t + g.ops.length, 0) });
const by = (list, key) => { const m = new Map(); for (const g of list) { const k = key(g); if (!m.has(k)) m.set(k, []); m.get(k).push(g); } return m; };
const companyURL = g => '/empresa/' + g.id;
const companyLink = g => `<a href="${companyURL(g)}">${esc(g.short)}</a>`;
const ops = n => `${num(n)} ${n > 1 ? 'operações' : 'operação'}`;
const doubtful = list => list.some(g => g.ops.some(o => o.suspect || !o.value));
const NOTE = '<p class="nota">Compras e vendas de ações e units da própria companhia declaradas à CVM. As vendas incluem ofertas públicas. Preços muito fora do padrão ficam em verificação e fora dos totais.</p>';
const tickers = c => c.tickers?.length ? ` (${c.tickers.join(', ')})` : '';
// Phrase courte sur le solde d'un ensemble d'opérations.
const verb = s => s.bought && s.sold ? `compraram ${reais(s.bought)} e venderam ${reais(s.sold)}` : s.bought ? `compraram ${reais(s.bought)}` : s.sold ? `venderam ${reais(s.sold)}` : 'declararam operações sem valor informado';

// Classement d'une liste par société : solde, achats, ventes.
function ranking(list) {
  return [...by(list, g => g.id).values()].map(l => ({ id: l[0].id, short: l[0].short, ...sum(l), doubtful: doubtful(l) })).sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || b.count - a.count);
}
const rankTable = rows => table(['Empresa', 'Saldo', 'Compras', 'Vendas', 'Operações'], rows.map(r => [companyLink(r), netCell(r.net) + (r.doubtful ? ' <abbr title="Há operações sem valor informado ou com preço em verificação">*</abbr>' : ''), r.bought ? reais(r.bought) : '0', r.sold ? reais(r.sold) : '0', num(r.count)]))
  + (rows.some(r => r.doubtful) ? '<p class="nota">* Há operações sem valor informado ou com preço em verificação.</p>' : '');
const podium = (rows, sign) => {
  const list = rows.filter(r => Math.sign(r.net) === sign).slice(0, 5), max = Math.max(...list.map(r => Math.abs(r.net)), 1);
  return `<ol class="podio ${sign > 0 ? 'b' : 'v'}">${list.map(r => `<li><a href="${companyURL(r)}"><span>${esc(r.short)}</span><b>${reais(Math.abs(r.net))}</b><i class="w${Math.max(2, Math.round(Math.abs(r.net) / max * 100))}"></i></a></li>`).join('') || '<li>Nenhum saldo neste sentido.</li>'}</ol>`;
};
const duel = rows => `<div class="duelo"><div><h3>${icon('compra')} Mais compraram</h3>${podium(rows, 1)}</div><div><h3>${icon('venda')} Mais venderam</h3>${podium(rows, -1)}</div></div>`;
const guideCards = ids => cards(GUIDES.filter(g => ids.includes(g.id)).map(g => ({ url: '/guia/' + g.id, icon: g.icon, name: g.title })));

export function home({ month, groups, trades, updated, delivered, companies, sectors, months, years, news = [], rankings = [] }) {
  const ranked = [...groups].sort((a, b) => b.net - a.net), b = ranked.find(g => g.net > 0), s = ranked.at(-1)?.net < 0 ? ranked.at(-1) : null;
  const name = monthName(month), all = sum(groups), rows = ranking(groups), known = new Set(companies.map(c => c.id));
  const hero = `<div class="abertura"><video muted loop playsinline preload="none" poster="/midia/rio.webp" data-src="/midia/rio.mp4" data-src-p="/midia/rio-p.mp4" aria-hidden="true" tabindex="-1"></video><div class="in"><h1>Quem está dentro da empresa está comprando ou vendendo?</h1><p>O dinheiro de quem conhece a casa conta uma história. Nós lemos os documentos oficiais e contamos para você, com calma e sem jargão.</p>
<form class="busca" role="search"><label for="q">Qual ação você acompanha?</label><div>${icon('lupa')}<input id="q" type="search" autocomplete="off" placeholder="Petrobras, VALE3, Itaú"></div><ul id="sugestoes" hidden></ul></form></div><button class="pausa" type="button" hidden>Pausar o vídeo</button>${wave()}</div>`;
  const title = b ? `${subject(b.body, b.short).text} compraram ${reais(b.bought)} em ações em ${name}` : `Quem comprou e quem vendeu ações em ${name}`;
  const body = `<section class="faixa manchete"><div class="in"><div><h2>${esc(title)}</h2><p class="abre">${b ? 'Foi o maior saldo de compras do mês entre os grupos internos das companhias abertas.' : ''}${s ? ` Na outra ponta, ${esc(lower(subject(s.body, s.short).text))} venderam ${reais(s.sold)}.` : ''}</p><p class="nota">Formulários entregues à CVM até ${fullDay(delivered)}. O documento informa o grupo, não o nome da pessoa.</p>${b ? `<p><a class="botao" href="${companyURL(b)}">Ver a história ${esc(of(b.short))}</a></p>` : ''}</div>${duel(rows)}</div></section>
${section('Com nome e cargo', (trades.length ? tradeList(trades, { person: t => t.personURL, company: t => known.has(slug(t.company)) ? '/empresa/' + slug(t.company) : null }) : '<p>Nenhuma declaração nos últimos 30 dias.</p>') + '<p><a class="botao" href="/pessoas">Ver todas as pessoas</a></p>', { cls: 'areia', lead: 'Diretores e conselheiros de empresas brasileiras registradas nos Estados Unidos declaram cada negócio à SEC, em regra em até dois dias úteis.' })}
<section class="cena"><img src="/midia/casa.webp" alt="Casa brasileira contemporânea com varanda de madeira, jardim e piscina" width="1500" height="844" loading="lazy"><div class="in"><h2>Por trás de cada venda, existe uma vida</h2><p>Uma filha que se casa, um imposto que vence, uma empresa que passa para a próxima geração. Vender não é sempre perder a confiança. Antes de se preocupar, veja o que costuma explicar o movimento.</p><ul class="motivos"><li>${icon('casa')}<span>Um projeto de família</span></li><li>${icon('imposto')}<span>Impostos sobre ações recebidas</span></li><li>${icon('sucessao')}<span>Sucessão</span></li><li>${icon('equilibrio')}<span>Diversificação</span></li></ul><a class="botao claro" href="/guia/como-ler-uma-venda">Quatro perguntas antes de reagir</a></div></section>
${section(`Ranking de ${name}, empresa por empresa`, `<div class="filtros"><button type="button" data-f="0" aria-pressed="true">Todos</button><button type="button" data-f="1" aria-pressed="false">Compraram</button><button type="button" data-f="-1" aria-pressed="false">Venderam</button></div><div id="rk" aria-live="polite">${rankTable(rows)}</div><button id="mais" class="botao" type="button" hidden>Mostrar todas</button>`, { id: 'ranking', lead: `${rows.length} companhias com negócios declarados: ${reais(all.bought)} em compras e ${reais(all.sold)} em vendas.` })}
${news.length ? section('Fatos relevantes que acabaram de sair', newsList(news.slice(0, 6)) + '<p><a class="botao" href="/fatos-relevantes">Ver todos</a></p>', { cls: 'areia', lead: 'O que as companhias foram obrigadas a contar ao mercado, com o documento oficial.' }) : ''}
<section class="faixa cidade"><video muted loop playsinline preload="none" poster="/midia/sp.webp" data-src="/midia/sp.mp4" aria-hidden="true" tabindex="-1"></video><div class="in"><h2>Escolha o seu setor</h2><p class="abre">Bancos, energia, agro, varejo: compare o movimento de quem dirige as empresas de um mesmo ramo.</p>${cards(sectors.map(x => ({ url: '/setor/' + x.id, icon: x.icon, name: x.name })))}</div></section>
${rankings.length ? section('A bolsa em rankings', cards(rankings.slice(0, 8).map(r => ({ url: '/ranking/' + r.id, icon: r.icon, name: r.title }))) + '<p><a class="botao" href="/rankings">Todos os rankings</a> · <a href="/estudos/concentracao">Estudo: concentração das compras e vendas</a></p>') : ''}
${section('Estudos e dados para a imprensa', cards([{url:'/estudos',name:'Estudos comparativos',text:'Séries históricas e tabelas reutilizáveis'},{url:'/imprensa',name:'Sala de imprensa',text:'Fontes, dados e contato editorial'}]))}
${section('Volte no tempo', `<div class="linha-tempo">${years.map(y => `<a href="/ano/${y}">${y}</a>`).join('')}</div>${cards(months.slice(0, 6).map(m => ({ url: '/mes/' + m, icon: 'calendario', name: capital(monthYear(m)) })))}`, { lead: `São ${num(months.length)} meses de declarações, desde ${monthYear(months.at(-1))}.` })}
<section class="faixa convite"><div class="in"><img src="/midia/janela.webp" alt="Pessoa de terno caminhando diante de uma grande janela com vista para a cidade" width="1000" height="1500" loading="lazy"><div><h2>Finanças sem pressa e sem susto</h2><p class="abre">Seis leituras curtas para entender o que uma compra diz, o que uma venda esconde e quando os insiders precisam ficar quietos.</p>${cards(GUIDES.map(g => ({ url: '/guia/' + g.id, icon: g.icon, name: g.title })))}</div></div></section>
<script type="application/json" id="d">${json(companies.map(c => { const r = rows.find(x => x.id === c.id); return r ? [c.id, c.short, c.tickers.join(' '), Math.round(r.net), r.count, r.doubtful ? 1 : 0] : [c.id, c.short, c.tickers.join(' ')]; }))}</script>`;
  return layout({ path: '/', title: 'Insiders na bolsa: quem compra e quem vende ações por dentro das empresas', description: `${title}. Veja o ranking de ${name}, as declarações com nome e o histórico de ${companies.length} empresas brasileiras. Atualizado em ${fullDay(updated)}.`, body, hero,
    data: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Webjornal', url: SITE + '/', inLanguage: 'pt-BR' },
      { '@context': 'https://schema.org', '@type': 'Dataset', name: 'Compras e vendas de ações por insiders de companhias brasileiras', description: 'Totais mensais por companhia e grupo interno, calculados a partir dos formulários públicos da CVM.', url: SITE + '/', license: 'https://opendatacommons.org/licenses/odbl/1-0/', temporalCoverage: `${months.at(-1)}/${months[0]}`, isBasedOn: 'https://dados.cvm.gov.br/dataset/cia_aberta-doc-vlmo', creator: { '@type': 'Organization', name: 'DeepSci Labs LLC' }, distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: SITE + '/dados.json' }] }] });
}

const PHOTO = { banco: 'paulista', seguro: 'paulista', obra: 'casa', turismo: 'baia', petroleo: 'baia', transporte: 'cidade', comercio: 'cidade', energia: 'cidade', tecnologia: 'paulista', telecom: 'cidade', grupo: 'paulista', agua: 'baia', saude: 'patio', educacao: 'patio', moda: 'patio' };
export const photo = s => PHOTO[s?.icon] || 'folhas';

export function companyPage({ company: c, form, trades, month, peers }) {
  const { short, groups } = c, s = c.sector, months = [...groups].sort((a, b) => b.month.localeCompare(a.month) || Math.abs(b.net) - Math.abs(a.net));
  const last = months[0].month, from = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`, year = groups.filter(g => g.month > from && g.month <= month);
  const recent = [...by(year, g => g.body)].map(([body, l]) => [body, sum(l)]).sort((a, b) => Math.abs(b[1].net) - Math.abs(a[1].net));
  const spoken = recent.filter(([, t]) => t.bought || t.sold), all = sum(groups);
  const lead = spoken.length ? `Nos 12 meses até ${monthYear(month)}, ${spoken.slice(0, 3).map(([body, t]) => `${esc(lower(subject(body, '').text.replace(/ d[oa] $/, '')))} ${verb(t)}`).join('; ')}.`
    : `Nenhuma compra ou venda declarada nos 12 meses até ${monthYear(month)}. O último movimento é de ${monthYear(last)}.`;
  const years = [...by(groups, g => g.month.slice(0, 4))].sort((a, b) => b[0].localeCompare(a[0])).map(([y, l]) => ({ label: y, ...sum(l) }));
  const lastOps = months.filter(g => g.month === last).flatMap(g => g.ops.map(o => ({ ...o, body: g.body })));
  // Prix moyen : seulement les opérations dont le prix est donné et plausible.
  const average = (g, sens) => { const l = g.ops.filter(o => o.sens === sens && o.price && o.quantity && !o.suspect), q = l.reduce((t, o) => t + o.quantity, 0); return q ? num(l.reduce((t, o) => t + o.quantity * o.price, 0) / q, 2) : ''; };
  const row = g => [`<a href="/mes/${g.month}">${monthYear(g.month)}</a>`, esc(plural(g.body)), g.bought ? reais(g.bought) : '0', average(g, 1), g.sold ? reais(g.sold) : '0', average(g, -1)];
  const head = ['Mês', 'Grupo', 'Compras', 'Preço médio (R$)', 'Vendas', 'Preço médio (R$)'];
  const title = `Ações ${of(short)}${tickers(c)}: insiders comprando ou vendendo?`;
  const account = c.accounts.at(-1), holders = c.ref?.holders.filter(h => h.kind === 'holder').sort((a, b) => b.total - a.total).slice(0, 4) || [], yearSum = sum(year);
  const facts = [has.resultados(c) && account.profit !== undefined && `<p><b>${account.profit < 0 ? 'menos ' : ''}${reais(Math.abs(account.profit))}</b><a href="/resultados/${c.id}">${account.profit < 0 ? 'prejuízo' : 'lucro'} em ${account.end.slice(0, 4)}</a></p>`,
    has.acionistas(c) && c.ref.base.people && `<p><b>${num(c.ref.base.people)}</b><a href="/acionistas/${c.id}">acionistas pessoas físicas</a></p>`, has.acionistas(c) && c.ref.base.free && `<p><b>${pct(c.ref.base.free)}</b>das ações em circulação</p>`,
    `<p><b>${num(all.count)}</b>operações de insiders desde ${months.at(-1).month.slice(0, 4)}</p>`].filter(Boolean);
  const questions = [[`Os insiders ${of(short)} estão comprando ou vendendo?`, yearSum.bought || yearSum.sold ? `Nos 12 meses até ${monthYear(month)}, somando todos os grupos, foram ${reais(yearSum.bought)} em compras e ${reais(yearSum.sold)} em vendas.` : `Não houve compra nem venda com valor declarado nos 12 meses até ${monthYear(month)}.`],
    [`Quem são os insiders ${of(short)}?`, `Os acionistas controladores, os membros do conselho de administração, da diretoria e do conselho fiscal, e as pessoas ligadas a eles. A CVM publica o movimento de cada grupo, sem o nome de quem negociou.`],
    c.tickers.length && [`Qual é o código das ações ${of(short)}?`, `${c.tickers.join(', ')}, na B3.`],
    s && [`Em que setor ${artigo(short)} atua?`, `No cadastro da CVM, a companhia está em <a href="/setor/${s.id}">${esc(s.name)}</a>.`],
    ['Isto é uma recomendação de compra?', 'Não. É uma leitura de documentos públicos. Veja o <a href="/aviso-legal">aviso ao investidor</a>.']];
  const body = `${tabs(c, 'empresa')}<section class="faixa resumo"><div class="in"><div class="numeros">${facts.join('')}</div></div></section>
${section('O que os números contam', `<div class="como leituras">${reading(c, month).map(([i, h, t]) => `<div>${icon(i)}<h3>${h}</h3><p>${t}</p></div>`).join('')}</div>`, { cls: 'areia' })}
${trades.length ? section('Declarações com nome, nos Estados Unidos', tradeList(trades, { person: t => t.personURL }), { cls: 'areia' }) : ''}
${section('O saldo, ano a ano', balance(years) + NOTE, { lead: `${ops(all.count)} desde ${monthYear(months.at(-1).month)}.` })}
${section(`Operações de ${monthYear(last)}`, table(['Data', 'Tipo', 'Grupo', 'Quantidade', 'Preço (R$)'], lastOps.slice(0, 60).map(o => [day(o.date), `<span class="${o.sens > 0 ? 'b' : 'v'}">${o.sens > 0 ? 'Compra' : 'Venda'}</span>`, esc(plural(o.body)), num(o.quantity), o.price ? num(o.price, 2) + (o.suspect ? ' (em verificação)' : '') : 'não informado']), 'tres')
    + (lastOps.length > 60 ? `<p class="nota">Primeiras 60 de ${lastOps.length} operações do mês.</p>` : '') + (form?.url ? `<p class="nota"><a href="${esc(form.url)}">Formulário na CVM</a>, entregue em ${fullDay(form.delivered)}.</p>` : ''), { cls: 'areia' })}
${section('Mês a mês, por grupo', table(head, months.slice(0, 24).map(row), 'dois') + (months.length > 24 ? `<details><summary>Ver os meses anteriores</summary>${table(head, months.slice(24).map(row), 'dois')}</details>` : '') + '<p class="nota">Os preços são os da época, sem ajuste por desdobramentos ou grupamentos.</p>')}
${c.stock ? section('Quantas ações cada grupo possui', stockTable(c), { cls: 'areia' }) : ''}
${holders.length && has.acionistas(c) ? section('Principais acionistas', `<div class="barras largas">${holders.map(h => `<div><span>${esc(h.name)}${h.control ? ' <em>controle</em>' : ''}</span><i class="pos w${Math.max(1, Math.round(h.total / holders[0].total * 100))}"></i><b>${pct(h.total)}</b></div>`).join('')}</div><p><a class="botao" href="/acionistas/${c.id}">Ver todos os acionistas</a></p>`) : ''}
${c.news.length ? section('Últimos documentos oficiais', newsList(c.news.slice(0, 5)) + (has.comunicados(c) ? `<p><a class="botao" href="/comunicados/${c.id}">Ver todos os comunicados</a></p>` : ''), { cls: 'areia' }) : ''}
${section('Perguntas frequentes', faq(questions))}
${section('Para ler com calma', guideCards(['como-ler-uma-compra', 'como-ler-uma-venda', 'periodo-vedado']), { cls: 'areia' })}
${peers.length ? section(`Outras empresas do setor`, cards(peers.map(p => ({ url: companyURL(p), name: p.short, text: p.tickers.join(', ') }))) + (s ? `<p><a class="botao" href="/setor/${s.id}">Comparar o setor inteiro</a></p>` : '')) : ''}`;
  return layout({ path: companyURL(c), title, index: all.count >= 5, crumbs: s ? [['/setores', 'Setores'], ['/setor/' + s.id, s.name]] : [['/empresas', 'Empresas']],
    description: `Quem compra e quem vende ações ${of(short)}${tickers(c)} por dentro: controladores, conselheiros e diretores, com valores, preço médio e histórico desde ${months.at(-1).month.slice(0, 4)}.`,
    about: { '@type': 'Organization', name: c.name, identifier: { '@type': 'PropertyValue', propertyID: 'CNPJ', value: c.cnpj } },
    hero: cover(`Quem compra e quem vende ações ${esc(of(short))} por dentro`, lead, photo(s), `<p class="ficha">${c.tickers.map(t => `<b>${t}</b>`).join('')}${s ? `<a href="/setor/${s.id}">${icon(s.icon)} ${esc(s.name)}</a>` : ''}<span>${esc(c.name)}, CNPJ ${esc(c.cnpj)}</span></p>`), body });
}

export function sectorPage({ sector: s, companies, month }) {
  const groups = companies.flatMap(c => c.groups), from = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`, year = groups.filter(g => g.month > from && g.month <= month), t = sum(year), rows = ranking(year);
  const years = [...by(groups, g => g.month.slice(0, 4))].sort((a, b) => b[0].localeCompare(a[0])).map(([y, l]) => ({ label: y, url: '/ano/' + y, ...sum(l) }));
  const body = `${rows.length ? section('Os maiores saldos em 12 meses', duel(rows)) + section('Todas as empresas com movimento', rankTable(rows), { cls: 'areia', lead: `Compras menos vendas nos 12 meses até ${monthYear(month)}.` }) : ''}
${section('O setor, ano a ano', balance(years) + NOTE)}
${(() => { const l = companies.filter(has.resultados).map(c => [c, c.accounts.at(-1)]).filter(x => x[1].profit !== undefined).sort((a, b) => b[1].profit - a[1].profit); return l.length > 1 ? section('Quem lucrou e quem perdeu no setor', table(['Empresa', 'Exercício', 'Resultado', 'Receita'], l.map(([c, a]) => [`<a href="/resultados/${c.id}">${esc(c.short)}</a>`, a.end.slice(0, 4), `<span class="${a.profit < 0 ? 'v' : 'b'}">${a.profit < 0 ? 'prejuízo de ' : ''}${reais(Math.abs(a.profit))}</span>`, a.revenue > 0 ? reais(a.revenue) : '']))) : ''; })()}
${section('Todas as empresas do setor', cards(companies.map(c => ({ url: companyURL(c), name: c.short, text: c.tickers.join(', ') }))), { cls: 'areia' })}`;
  return layout({ path: '/setor/' + s.id, title: `${s.name}: onde os insiders compram e vendem ações`, crumbs: [['/setores', 'Setores']], index: groups.length >= 5,
    description: `${companies.length} empresas de ${lower(s.name)}: compras e vendas de ações por controladores, conselheiros e diretores, com ranking de 12 meses e histórico.`,
    hero: cover(`${esc(s.name)}: quem compra e quem vende por dentro`, rows.length ? `Nos 12 meses até ${monthYear(month)}, os insiders de ${rows.length} empresas do setor compraram ${reais(t.bought)} e venderam ${reais(t.sold)}.` : `Nenhuma operação nos 12 meses até ${monthYear(month)}.`, photo(s)), body });
}

export function monthPage({ month, groups, previous, next, partial, before, lastYear }) {
  const rows = ranking(groups), t = sum(groups), name = monthYear(month);
  const bodies = [...by(groups, g => g.body)].map(([b, l]) => ({ label: plural(b), url: BODIES[b] ? '/grupo/' + BODIES[b][0] : null, ...sum(l) })).sort((a, b) => b.bought + b.sold - a.bought - a.sold);
  const sectors = [...by(groups.filter(g => g.sector), g => g.sector.id)].map(([id, l]) => ({ label: l[0].sector.name, url: '/setor/' + id, ...sum(l) })).sort((a, b) => b.bought + b.sold - a.bought - a.sold).slice(0, 8);
  const said = (l, when) => { const x = sum(l); return `${when} foram ${reais(x.bought)} em compras e ${reais(x.sold)} em vendas, em ${new Set(l.map(g => g.id)).size} empresas.`; };
  const buyers = rows.filter(r => r.net > 0).length, sellers = rows.filter(r => r.net < 0).length, share = t.sold ? Math.max(...groups.map(g => g.sold)) / t.sold * 100 : 0;
  const text = [`Em ${name}, ${buyers} empresas tiveram mais compras do que vendas entre os seus insiders, e ${sellers} tiveram o contrário.`, before && said(before, `No mês anterior, ${monthYear(previous)},`), lastYear && said(lastYear, `Um ano antes, em ${monthYear(lastYear[0].month)},`), share > 40 && `Atenção ao total de vendas: um único grupo de uma só empresa responde por ${pct(share, 0)} dele.`].filter(Boolean);
  const body = `${section('O mês em contexto', `<div class="leitura">${text.map(p => `<p>${p}</p>`).join('')}</div>`)}${section('Os maiores saldos do mês', duel(rows))}${section('Quem se moveu: controladores, conselho ou diretoria', balance(bodies), { cls: 'areia' })}
${sectors.length ? section('Os setores mais ativos', balance(sectors)) : ''}${section(`Todas as empresas de ${name}`, rankTable(rows) + NOTE, { cls: 'areia' })}
<nav class="vizinhos in" aria-label="Outros meses">${previous ? `<a href="/mes/${previous}">Mês anterior: ${monthYear(previous)}</a>` : ''}${next ? `<a href="/mes/${next}">Mês seguinte: ${monthYear(next)}</a>` : ''}</nav>`;
  return layout({ path: '/mes/' + month, title: `Insiders em ${name}: quem comprou e quem vendeu ações`, crumbs: [['/meses', 'Mês a mês'], ['/ano/' + month.slice(0, 4), month.slice(0, 4)]], index: !partial,
    description: `Em ${name}, insiders de ${rows.length} empresas brasileiras compraram ${reais(t.bought)} e venderam ${reais(t.sold)} em ações. Ranking completo por empresa.`,
    hero: cover(`Quem comprou e quem vendeu ações em ${name}`, `${rows.length} empresas, ${reais(t.bought)} em compras e ${reais(t.sold)} em vendas.${partial ? ' As entregas deste mês ainda estão chegando à CVM.' : ''}`, 'cidade'), body });
}

export function yearPage({ year, groups, all, month }) {
  const rows = ranking(groups), t = sum(groups), open = year === month.slice(0, 4) && !month.endsWith('-12');
  const list = [...by(groups, g => g.month)].sort((a, b) => a[0].localeCompare(b[0])).map(([m, l]) => ({ label: capital(monthName(m)), url: '/mes/' + m, ...sum(l) }));
  const body = `${section(`Os maiores saldos de ${year}`, duel(rows))}${section('Mês a mês', balance(list), { cls: 'areia' })}${section('As 100 empresas com maior movimento', rankTable(rows.slice(0, 100)) + NOTE)}<nav class="linha-tempo in" aria-label="Outros anos">${all.map(y => `<a href="/ano/${y}"${y === year ? ' aria-current="page"' : ''}>${y}</a>`).join('')}</nav>`;
  return layout({ path: '/ano/' + year, title: `Insiders em ${year}: as empresas com mais compras e vendas`, crumbs: [['/meses', 'Mês a mês']],
    description: `Em ${year}, insiders de ${rows.length} empresas brasileiras compraram ${reais(t.bought)} e venderam ${reais(t.sold)} em ações. Ranking anual por empresa.`,
    hero: cover(`As empresas em que os insiders mais compraram e venderam em ${year}`, `${reais(t.bought)} em compras e ${reais(t.sold)} em vendas, em ${rows.length} empresas.${open ? ` Dados até ${monthName(month)}.` : list.length < 12 ? ` A base pública só cobre ${list.length > 1 ? list.length + ' meses' : lower(list[0].label)} deste ano.` : ''}`, 'paulista'), body });
}

export function bodyPage({ body: b, groups, month }) {
  const [id, name, text] = BODIES[b], from = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`, year = groups.filter(g => g.month > from && g.month <= month), rows = ranking(year), t = sum(year);
  const years = [...by(groups, g => g.month.slice(0, 4))].sort((x, y) => y[0].localeCompare(x[0])).map(([y, l]) => ({ label: y, url: '/ano/' + y, ...sum(l) }));
  return layout({ path: '/grupo/' + id, title: `${name} comprando e vendendo ações: ranking de 12 meses`, crumbs: [['/empresas', 'Empresas']],
    description: `As empresas em que os ${lower(name)} mais compraram e mais venderam ações nos 12 meses até ${monthYear(month)}, segundo os formulários da CVM.`,
    hero: cover(`Onde os ${lower(name)} mais compram e vendem ações`, `${text} Nos 12 meses até ${monthYear(month)}, eles compraram ${reais(t.bought)} e venderam ${reais(t.sold)}.`, 'paulista'),
    body: section('Os maiores saldos em 12 meses', duel(rows)) + section('Ano a ano', balance(years) + NOTE, { cls: 'areia' }) + section('As 100 empresas com maior movimento', rankTable(rows.slice(0, 100))) });
}

export function personPage({ person: p, known }) {
  const g = p.grouped, companies = [...new Set(g.map(t => t.company))], link = { company: t => known.has(slug(t.company)) ? '/empresa/' + slug(t.company) : null };
  const where = companies.map(c => of(c)).join(' e ');
  return layout({ path: p.url, title: `${p.name}: compras e vendas de ações ${where}`, crumbs: [['/pessoas', 'Com nome']],
    description: `Negócios com ações ${where} declarados à SEC por ${p.name}, com data, quantidade, valor e link para o documento oficial.`,
    about: { '@type': 'Person', name: p.name },
    hero: cover(`${esc(p.name)} e as ações ${esc(where)}`, `Declarações públicas entregues à SEC. Função informada na declaração mais recente: ${esc(g[0].role)}. Documento entregue em ${fullDay(p.trades[0].filed)}.`),
    body: section('Resumo', tradeList(g, link)) + section('Cada negócio declarado', table(['Data', 'Tipo', 'Empresa', 'Quantidade', 'Declaração'], p.trades.map(t => [fullDay(t.date), `<span class="${t.sens > 0 ? 'b' : 'v'}">${t.sens > 0 ? 'Compra' : 'Venda'}</span>`, esc(t.company), num(t.shares), `<a href="${esc(t.url)}">${fullDay(t.filed)}</a>`]), 'tres')
      + '<p class="nota">O documento não informa o motivo do negócio. Encontrou um erro? Veja <a href="/correcoes">como pedir uma correção</a>.</p>', { cls: 'areia' }) + section('Para entender', guideCards(['formulario-4-empresas-brasileiras', 'como-ler-uma-venda', 'como-ler-uma-compra'])) });
}

// Étude descriptive originale : concentration par compagnie, jamais par personne.
export function concentrationPage({ groups, month, delivered }) {
  const from = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`;
  const selected = groups.filter(g => g.month > from && g.month <= month);
  const rows = ranking(selected), t = sum(selected);
  const side = (field, label, total) => {
    const leaders = rows.filter(r => r[field] > 0).sort((a,b) => b[field] - a[field] || a.id.localeCompare(b.id)).slice(0,5);
    const share = total ? leaders.reduce((v,r) => v + r[field], 0) / total * 100 : null;
    return section(label, share === null ? '<p>Sem valor declarado elegível no período.</p>' : '<p class="abre">As cinco maiores (ou menos, se houver) representam ' + pct(share, 1) + ' do total de ' + reais(total) + '.</p>' + table(['Empresa', 'Valor declarado', 'Participação'], leaders.map(r => [companyLink(r), reais(r[field]), pct(r[field] / total * 100, 1)])));
  };
  return layout({ path: '/estudos/concentracao', title: 'Concentração das compras e vendas de insiders na bolsa brasileira', index: t.bought > 0 || t.sold > 0,
    description: `Nos 12 meses até ${monthYear(month)}, as operações declaradas à CVM em ${rows.length} companhias totalizaram ${reais(t.bought)} em compras e ${reais(t.sold)} em vendas.`,
    hero: cover('Onde se concentram as compras e vendas de insiders?', `Nos 12 meses até ${monthYear(month)}, foram registrados ${reais(t.bought)} em compras e ${reais(t.sold)} em vendas em ${rows.length} companhias.`, 'paulista'),
    body: section('',editorial(month,delivered)) + side('bought', 'Maiores compras', t.bought) + side('sold', 'Maiores vendas', t.sold) + section('Exportar dados',download('webjornal-concentracao-'+month,[['companhia','compras_brl','vendas_brl'],...rows.map(r=>[r.label||r.short||r.id,r.bought,r.sold])])) + section('Como calculamos', '<p>Somamos os valores elegíveis por companhia e dividimos os cinco maiores totais pelo total de cada sentido, separadamente. A base inclui grupos internos, não pessoas identificadas; excluímos preços em verificação dos valores. Não somamos dados da SEC, não inferimos coordenação e não medimos retorno de investimento.</p>' + NOTE + '<p><a href="/dados.json">Dados derivados (JSON, ODbL)</a> · <a href="/mes/' + month + '">Último mês completo</a> · <a href="/rankings">Outros rankings</a></p>') });
}

export function guidePage(g) {
  const rest = g.related ? GUIDES.filter(x=>g.related.includes(x.id)) : GUIDES.filter(x => x.id !== g.id).slice(0, 3);
  const author={'@type':'Organization',name:'Redação Webjornal',url:SITE+'/sobre'};
  const byline='<div class="press-byline"><p><strong>Redação Webjornal</strong> · <a href="/sobre">Equipe editorial e responsabilidades</a></p>' +
    (g.firstSeen?'<p>Disponibilidade pública documentada desde pelo menos <time datetime="'+esc(g.firstSeen)+'">'+fullDay(g.firstSeen)+'</time> (UTC).</p>':'')+
    (g.published?'<p>Publicação: <time datetime="'+esc(g.published)+'">'+fullDay(g.published)+'</time> (UTC).</p>':'')+
    '<p>Versão editorial: <time datetime="'+esc(g.edition)+'">'+fullDay(g.edition)+'</time> (UTC).</p><p class="nota">Texto preparado com auxílio de IA; <a href="/politica-editorial">política editorial</a> · <a href="/automacao-e-ia">como usamos IA</a> · <a href="/correcoes">pedir correção</a>.</p></div>';
  return layout({ path: '/guia/' + g.id, title: g.title, description: g.lead, crumbs: [['/guias', 'Guias']], hero: cover(esc(g.title), esc(g.lead), 'patio'),
    data: [{ '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.lead, inLanguage: 'pt-BR', image: SITE + '/midia/cartao.jpg', author, publisher: { '@type': 'Organization', name: 'DeepSci Labs LLC' }, mainEntityOfPage: SITE + '/guia/' + g.id, ...(g.published?{datePublished:g.published}:{}),dateModified:g.edition,citation:g.sources.map(([name,url])=>({'@type':'CreativeWork',name,url})) }],
    body: section('',byline + `<div class="leitura">${g.body.map(([h, t]) => `<h2>${esc(h)}</h2><p>${esc(t)}</p>`).join('')}<h2>Fontes</h2><ul>${g.sources.map(([n, u]) => `<li><a href="${esc(u)}">${esc(n)}</a></li>`).join('')}</ul><p class="nota">Texto informativo, não é aconselhamento jurídico nem recomendação de investimento.</p></div>`) +
    section('Pratique com os dados',cards([{url:'/imprensa/explorador',name:'Explorador CVM',text:'Filtros e exportação CSV.'},{url:'/estudos',name:'Estudos comparativos',text:'Séries, setores, cobertura e método.'},{url:'/imprensa',name:'Sala de imprensa',text:'Recursos para apuração e citação.'}]))+
    section('Continue por aqui', cards(rest.map(x => ({ url: '/guia/' + x.id, icon: x.icon, name: x.title }))), { cls: 'areia' }) });
}

export function indexes({ companies, sectors, months, years, people, bodies, news = [] }) {
  const letters = by([...companies].sort((a, b) => slug(a.short).localeCompare(slug(b.short))), c => /[a-z]/.test(slug(c.short)[0]) ? slug(c.short)[0].toUpperCase() : '0 a 9');
  return {
    'empresas.html': layout({ path: '/empresas', title: 'Todas as empresas: ações compradas e vendidas por insiders', description: `De A a Z, ${companies.length} empresas brasileiras com compras e vendas de ações declaradas por controladores, conselheiros e diretores.`,
      hero: cover('Todas as empresas, de A a Z', `${companies.length} companhias com pelo menos uma compra ou venda declarada.`, 'cidade'),
      body: section('Por grupo interno', cards(bodies.map(b => BODIES[b]).map(([id, name, text]) => ({ url: '/grupo/' + id, icon: 'pessoas', name, text })))) + section('De A a Z', `<div class="alfabeto">${[...letters].map(([l, list]) => `<div><h3>${l}</h3><ul>${list.map(c => `<li>${companyLink(c)}${c.tickers.length ? ` <small>${c.tickers.join(', ')}</small>` : ''}</li>`).join('')}</ul></div>`).join('')}</div>`, { cls: 'areia' }) }),
    'setores.html': layout({ path: '/setores', title: 'Insiders por setor: bancos, energia, agro, varejo e mais', description: 'Compare as compras e vendas de ações por quem dirige as empresas de um mesmo setor.',
      hero: cover('Escolha um setor', 'Em qual ramo quem está dentro está comprando mais? Compare antes de decidir.', 'paulista'), body: section('', cards(sectors.map(s => ({ url: '/setor/' + s.id, icon: s.icon, name: s.name, text: `${s.count} ${s.count > 1 ? 'empresas' : 'empresa'}` })))) }),
    'meses.html': layout({ path: '/meses', title: 'Insiders mês a mês: o arquivo completo', description: `Compras e vendas de ações por insiders brasileiros, mês a mês, desde ${monthYear(months.at(-1))}.`,
      hero: cover('O arquivo, mês a mês', `Cada mês desde ${monthYear(months.at(-1))}.`, 'baia'), body: years.map((y, i) => section(`<a href="/ano/${y}">${y}</a>`, `<div class="linha-tempo">${months.filter(m => m.startsWith(y)).reverse().map(m => `<a href="/mes/${m}">${capital(monthName(m))}</a>`).join('')}</div>`, { cls: i % 2 ? 'areia' : '' })).join('') }),
    'pessoas.html': layout({ path: '/pessoas', title: 'Diretores e conselheiros brasileiros: compras e vendas com nome', description: 'Quem comprou e quem vendeu ações de empresas brasileiras registradas nos Estados Unidos, com nome, cargo e link para o documento oficial.',
      hero: cover('Quem comprou e quem vendeu, com nome', 'Empresas brasileiras registradas nos Estados Unidos. Cada linha leva à declaração oficial.'), body: section('', people.length ? cards(people.map(p => ({ url: p.url, icon: p.grouped[0].sens > 0 ? 'compra' : 'venda', name: p.name, text: `${esc(p.grouped[0].company)}, ${esc(p.grouped[0].role)}` }))) : '<p>Nenhuma declaração no momento.</p>') + section('Para entender', guideCards(['formulario-4-empresas-brasileiras', 'cvm-ou-sec', 'o-que-e-um-insider']), { cls: 'areia' }) }),
    'fatos-relevantes.html': layout({ path: '/fatos-relevantes', title: 'Fatos relevantes de hoje: o que as empresas da bolsa divulgaram', index: news.length > 0, description: 'Os fatos relevantes mais recentes das empresas brasileiras, com data, empresa e link para o documento oficial na CVM.',
      hero: cover('Fatos relevantes das empresas da bolsa', news.length ? `Os ${news.length} mais recentes. O último é de ${fullDay(news[0].date)}.` : '', 'cidade'),
      body: section('', (news.length ? newsList(news) : '<p>Nenhum documento no momento.</p>') + '<p class="nota">Títulos escritos pelas próprias companhias. Os documentos completos ficam no sistema da CVM.</p>') + section('Procure uma empresa', '<p>Cada empresa tem uma página com os seus comunicados, avisos e fatos relevantes.</p><p><a class="botao" href="/empresas">Empresas de A a Z</a></p>', { cls: 'areia' }) }),
    'guias.html': layout({ path: '/guias', title: 'Guias: entender as compras e vendas dos insiders', description: 'Guias sobre insiders, fontes CVM e SEC, análise de negociações, comparação de períodos e apuração jornalística.',
      hero: cover('Entenda em poucos minutos', 'Sem jargão, com o link para a regra oficial.', 'patio'), body: section('', cards(GUIDES.map(g => ({ url: '/guia/' + g.id, icon: g.icon, name: g.title, text: esc(g.lead) }))) + '<p><a class="botao" href="/glossario">Abrir o glossário</a></p>') }),
  };
}


