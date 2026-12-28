// Pages de fond : actionnaires, résultats, rémunération, communiqués, classements et glossaire.
import { balance, cards, cover, layout, section, table } from './base.mjs';
import { icon } from './icones.mjs';
import { capital, esc, fullDay, json, lower, monthName, monthYear, num, pct, reais, signed } from './formatos.mjs';
import { NEWS } from './fundamentos.mjs';
import { of } from './nomes.mjs';

const SOURCE = {
  fre: '<p class="nota">Fonte: formulário de referência entregue pela companhia à CVM. Os números são os declarados por ela.</p>',
  dfp: '<p class="nota">Fonte: demonstrações financeiras padronizadas (DFP) e informações trimestrais (ITR) entregues à CVM, consolidadas quando existem.</p>',
};
const codes = c => c.tickers.length ? ` (${c.tickers.join(', ')})` : '';
const banking = c => ['banco', 'seguro'].includes(c.sector?.icon);
const median = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
export const faq = list => `<div class="perguntas">${list.filter(Boolean).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>`;

// Quelles pages existent pour une société : une page n'est créée que si elle a de quoi être utile.
export const has = {
  acionistas: c => Boolean(c.ref?.base && (c.ref.base.people || c.ref.holders.length) && c.ref.shares?.total),
  resultados: c => c.accounts.length >= 2,
  remuneracao: c => Boolean(c.ref?.pay.some(p => !p.forecast)),
  comunicados: c => c.news.length >= 5,
};
const TABS = { empresa: 'Insiders', acionistas: 'Acionistas', resultados: 'Resultados', remuneracao: 'Remuneração', comunicados: 'Comunicados' };
export const tabs = (c, current) => `<nav class="abas" aria-label="Páginas da empresa"><div class="in">${Object.entries(TABS).filter(([k]) => k === 'empresa' || has[k](c)).map(([k, n]) => `<a href="/${k}/${c.id}"${k === current ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div></nav>`;
const shell = (c, kind, o) => layout({ ...o, path: `/${kind}/${c.id}`, crumbs: [['/empresas', 'Empresas'], ['/empresa/' + c.id, c.short]], body: tabs(c, kind) + o.body });

const growth = (a, b) => a > 0 && b > 0 ? (b / a - 1) * 100 : null;
const change = g => g === null ? '' : Math.abs(g) < 0.5 ? 'praticamente estável' : `${g > 0 ? 'alta' : 'queda'} de ${pct(Math.abs(g))}`;
const result = v => v === undefined ? 'não informado' : `<span class="${v < 0 ? 'v' : 'b'}">${v < 0 ? 'prejuízo de ' : ''}${reais(Math.abs(v))}</span>`;

export function resultsPage(c, peers, photo) {
  const list = [...c.accounts].reverse(), [now, before] = list, year = now.end.slice(0, 4), q = c.quarters.at(-1), old = q && c.quarters.find(x => x.end === `${Number(q.end.slice(0, 4)) - 1}${q.end.slice(4)}`);
  const quarter = x => `${Math.ceil(Number(x.end.slice(5, 7)) / 3)}º trimestre de ${x.end.slice(0, 4)}`;
  const max = Math.max(...list.map(x => Math.abs(x.profit || 0)), 1);
  const trades = new Map(); for (const g of c.groups) { const y = g.month.slice(0, 4), t = trades.get(y) || { bought: 0, sold: 0 }; t.bought += g.bought; t.sold += g.sold; trades.set(y, t); }
  const g1 = before && growth(before.revenue, now.revenue), g2 = before && growth(before.profit, now.profit);
  const said = [now.revenue > 0 ? `Em ${year}, a receita ${of(c.short)} foi de ${reais(now.revenue)}${g1 !== null && before ? `, ${change(g1)} em relação a ${before.end.slice(0, 4)}` : ''}.` : '',
    now.profit !== undefined ? `O resultado do ano foi ${now.profit < 0 ? 'um prejuízo' : 'um lucro'} de ${reais(Math.abs(now.profit))}${g2 !== null && before ? `, ${change(g2)}` : ''}.` : ''].filter(Boolean).join(' ');
  const best = [...list].filter(x => x.profit > 0).sort((a, b) => b.profit - a.profit)[0], losses = list.filter(x => x.profit < 0).map(x => x.end.slice(0, 4));
  const body = `${section('Lucro ou prejuízo, ano a ano', `<div class="barras">${list.map(x => `<div><span>${x.end.slice(0, 4)}</span><i class="${x.profit < 0 ? 'neg' : 'pos'} w${x.profit === undefined ? 0 : Math.max(1, Math.round(Math.abs(x.profit) / max * 100))}"></i><b>${result(x.profit)}</b></div>`).join('')}</div><p>${best ? `O melhor resultado do período foi o de ${best.end.slice(0, 4)}, com lucro de ${reais(best.profit)}. ` : ''}${losses.length ? `Houve prejuízo em ${losses.reverse().join(', ').replace(/, ([^,]*)$/, ' e $1')}.` : `Nenhum prejuízo nos ${list.length} anos mostrados.`}</p>`)}
${section('Os números principais', table(['Exercício', 'Receita', 'Resultado', ...(banking(c) ? [] : ['Margem líquida']), 'Patrimônio líquido', 'Retorno sobre o patrimônio'], list.map(x => [x.end.endsWith('-12-31') ? x.end.slice(0, 4) : fullDay(x.end), x.revenue > 0 ? reais(x.revenue) : 'não informada', result(x.profit), ...(banking(c) ? [] : [x.revenue > 0 && x.profit !== undefined && Math.abs(x.profit / x.revenue) < 10 ? pct(x.profit / x.revenue * 100) : '']), x.equity === undefined ? '' : signed(x.equity), x.equity > 0 && x.profit !== undefined && Math.abs(x.profit / x.equity) < 10 ? pct(x.profit / x.equity * 100) : '']))
    + `<p>O retorno sobre o patrimônio compara o lucro do ano com o que pertence aos acionistas no fim do ano.${banking(c) ? ' Para bancos e seguradoras, a receita segue um plano de contas próprio e não deve ser comparada com a de outros setores.' : ' A margem líquida mostra quanto sobra de cada R$ 100 de receita.'}</p>` + SOURCE.dfp, { cls: 'areia' })}
${q ? section(`O ${quarter(q)}`, `<p class="abre">${q.revenue > 0 ? `Receita de ${reais(q.revenue)}` : 'Receita não informada'} e ${q.profit < 0 ? 'prejuízo' : 'lucro'} de ${reais(Math.abs(q.profit || 0))} no trimestre${old && growth(old.profit, q.profit) !== null ? `, com o lucro em ${change(growth(old.profit, q.profit))} sobre o mesmo período do ano anterior` : ''}.</p>` + table(['Trimestre', 'Receita', 'Resultado'], [...c.quarters].reverse().map(x => [capital(quarter(x)), x.revenue > 0 ? reais(x.revenue) : 'não informada', result(x.profit)])) + '<p class="nota">O quarto trimestre não tem formulário próprio: ele entra no resultado do ano.</p>') : ''}
${section('Enquanto isso, o que faziam os insiders?', table(['Ano', 'Resultado', 'Compras de insiders', 'Vendas de insiders'], list.filter(x => trades.has(x.end.slice(0, 4))).map(x => { const t = trades.get(x.end.slice(0, 4)); return [`<a href="/ano/${x.end.slice(0, 4)}">${x.end.slice(0, 4)}</a>`, result(x.profit), t.bought ? reais(t.bought) : '0', t.sold ? reais(t.sold) : '0']; })) + `<p>Lucro alto com vendas altas não é contradição: uma única oferta pública do controlador pode explicar o total de vendas de um ano. Veja o detalhe na <a href="/empresa/${c.id}">página de insiders ${esc(of(c.short))}</a>.</p>`, { cls: 'areia' })}
${section('Perguntas frequentes', faq([
    now.profit !== undefined && [`Qual foi o ${now.profit < 0 ? 'prejuízo' : 'lucro'} ${of(c.short)} em ${year}?`, `${result(now.profit).replace(/<[^>]*>/g, '')}, segundo as demonstrações financeiras entregues à CVM.`],
    now.revenue > 0 && [`Qual é a receita ${of(c.short)}?`, `${reais(now.revenue)} em ${year}.`],
    now.equity !== undefined && [`Qual é o patrimônio líquido ${of(c.short)}?`, `${signed(now.equity)} em ${fullDay(now.end)}.${now.equity < 0 ? ' Um valor negativo significa que as obrigações superam os bens e direitos.' : ''}`],
    q && [`Qual é o último resultado trimestral ${of(c.short)}?`, `O do ${quarter(q)}: ${q.profit < 0 ? 'prejuízo' : 'lucro'} de ${reais(Math.abs(q.profit || 0))}.`]]))}
${peers.length ? section('Compare com empresas do setor', cards(peers.map(p => { const x = p.accounts.at(-1); return { url: '/resultados/' + p.id, name: p.short, text: `${x.profit < 0 ? 'Prejuízo' : 'Lucro'} de ${reais(Math.abs(x.profit || 0))} em ${x.end.slice(0, 4)}` }; })), { cls: 'areia' }) : ''}`;
  return shell(c, 'resultados', { title: `${now.profit < 0 ? 'Resultado' : 'Lucro'} ${of(c.short)}${codes(c)}: receita e patrimônio ano a ano`, index: list.length >= 3,
    description: `${said} Veja o histórico desde ${list.at(-1).end.slice(0, 4)} e o último trimestre, com dados da CVM.`, hero: cover(`Receita e lucro ${esc(of(c.short))}, ano a ano`, said, photo), body });
}

export function holdersPage(c, peers, photo) {
  const { shares, base, holders, women } = c.ref, order = { holder: 0, people: 1, others: 2, treasury: 3 };
  const list = [...holders].sort((a, b) => order[a.kind] - order[b.kind] || b.total - a.total), named = list.filter(h => h.kind === 'holder'), control = list.filter(h => h.control);
  const label = h => h.kind === 'people' ? `${h.count > 1 ? h.count + ' pessoas físicas' : 'Uma pessoa física'}` : h.kind === 'others' ? 'Demais acionistas' : h.kind === 'treasury' ? 'Ações em tesouraria' : esc(h.name);
  const max = Math.max(...list.map(h => h.total), 1), top = named[0];
  const lead = `${control.length ? `O controle está com ${control.slice(0, 3).map(label).map(lower2).join(', ').replace(/, ([^,]*)$/, ' e $1')}, que ${control.length > 1 ? 'somam' : 'tem'} ${pct(control.reduce((t, h) => t + h.total, 0))} do capital.` : 'O formulário não aponta um acionista controlador direto.'} ${base.free ? `${pct(base.free)} das ações circulam no mercado.` : ''}`;
  const body = `${section('Quem tem mais ações', `<div class="barras largas">${list.map(h => `<div><span>${label(h)}${h.control ? ' <em>controle</em>' : ''}</span><i class="pos w${Math.max(1, Math.round(h.total / max * 100))}"></i><b>${pct(h.total, 2)}</b></div>`).join('')}</div><p class="nota">Participação direta no capital total. Aparecem o controle e quem tem 5% ou mais de uma classe de ações. As pessoas físicas são somadas, sem nome.</p>${shares.pn ? table(['Acionista', 'Ordinárias (ON)', 'Preferenciais (PN)', 'Total'], list.map(h => [label(h), pct(h.on, 2), pct(h.pn, 2), pct(h.total, 2)])) : ''}` + SOURCE.fre)}
${section('A base de acionistas', `<div class="numeros"><p><b>${num(base.people)}</b>pessoas físicas</p><p><b>${num(base.firms)}</b>pessoas jurídicas</p><p><b>${num(base.funds)}</b>investidores institucionais</p><p><b>${num(shares.total)}</b>ações no capital</p></div>
<p>${shares.pn && shares.on ? `O capital tem ${num(shares.on)} ações ordinárias, que dão direito a voto, e ${num(shares.pn)} preferenciais, em regra com prioridade nos dividendos.` : shares.on ? 'O capital tem somente ações ordinárias: cada uma dá direito a um voto.' : ''}${base.date ? ` Posição informada para a assembleia de ${fullDay(base.date)}.` : ''}</p>${women && women.silent < women.all ? `<p>No conselho de administração, ${women.women} das ${women.all} cadeiras efetivas ${women.women === 1 ? 'é ocupada por uma mulher' : 'são ocupadas por mulheres'}, segundo a declaração dos próprios membros. Veja o <a href="/ranking/mulheres-no-conselho">ranking das empresas</a>.</p>` : ''}`, { cls: 'areia' })}
${c.stock ? section('O que cada grupo interno possui', stockTable(c) + `<p>Um grupo pode diminuir sem vender: basta que um membro deixe o cargo. Para ver compras e vendas de fato, abra a <a href="/empresa/${c.id}">página de insiders</a>.</p>`) : ''}
${section('Perguntas frequentes', faq([
    [`Quem controla ${artigo(c.short)}?`, control.length ? `Segundo o formulário de referência: ${control.map(h => `${label(h)}, com ${pct(h.total, 2)} do capital`).join('; ')}.` : 'O formulário não indica controlador entre os acionistas diretos.'],
    [`Quantos acionistas ${artigo(c.short)} tem?`, `${num(base.people)} pessoas físicas, ${num(base.firms)} pessoas jurídicas e ${num(base.funds)} investidores institucionais.`],
    [`Quantas ações ${artigo(c.short)} tem?`, `${num(shares.total)} no total.`],
    base.free && [`Qual é o free float ${of(c.short)}?`, `${pct(base.free, 2)}. É a parte das ações que não está com o controle, com administradores nem em tesouraria.`],
    top && !top.control && [`Qual é o maior acionista institucional nomeado?`, `${label(top)}, com ${pct(top.total, 2)} do capital.`]]), { cls: c.stock ? 'areia' : '' })}
${peers.length ? section('Acionistas de outras empresas do setor', cards(peers.map(p => ({ url: '/acionistas/' + p.id, name: p.short, text: p.ref.base.free ? `${pct(p.ref.base.free)} em circulação` : '' })))) : ''}`;
  return shell(c, 'acionistas', { title: `Acionistas ${of(c.short)}${codes(c)}: quem são os donos`, description: `${lead.replace(/<[^>]*>/g, '')} Principais acionistas, número de investidores e total de ações.`, hero: cover(`Quem são os donos ${esc(of(c.short))}`, lead, photo), body });
}
const lower2 = s => /pessoas? físicas?/.test(s) ? lower(s) : s;
const artigo = name => (of(name).startsWith('do ') ? 'o ' : 'a ') + name;
export function stockTable(c) {
  const { month, now, old, before } = c.stock, share = c.ref?.shares?.total;
  const sum = [...now.values()].reduce((a, b) => a + b, 0), fits = share && sum <= share * 1.001;
  return table(['Grupo', `Início de ${monthYear(month)}`, ...(old ? [`Início de ${monthYear(before)}`, 'Variação'] : []), ...(fits ? ['Parte do capital'] : [])], [...now].sort((a, b) => b[1] - a[1]).map(([b, v]) => { const o = old?.get(b); return [esc(NAMES[b] || b), num(v), ...(old ? [o === undefined ? '' : num(o), o ? change2(v, o) : ''] : []), ...(fits ? [pct(v / share * 100, v / share < 0.001 ? 4 : 2)] : [])]; })) + '<p class="nota">Quantidade de ações da própria companhia em nome de cada grupo e de pessoas ligadas, segundo o formulário mensal da CVM, sem ajuste por desdobramentos ou grupamentos.</p>';
}
const change2 = (v, o) => { const g = (v / o - 1) * 100; return Math.abs(g) < 0.05 ? 'estável' : `${g > 0 ? 'mais' : 'menos'} ${Math.abs(g) > 1000 ? 'de 1.000%' : pct(Math.abs(g))}`; };
export const NAMES = { Controlador: 'Controladores', 'Conselho de Administração': 'Conselheiros', Diretor: 'Diretores', 'Conselho Fiscal': 'Conselho fiscal', 'Órgão Estatutário': 'Outros órgãos estatutários' };

export function payPage(c, peers, photo) {
  const real = c.ref.pay.filter(p => !p.forecast), year = real.map(p => p.year).sort().at(-1), now = real.filter(p => p.year === year), board = now.find(p => /Diretoria/.test(p.body)), council = now.find(p => p.body === 'Conselho de Administração');
  const old = board && c.ref.pay.find(p => p.body === board.body && p.year === String(Number(year) - 1)), g = old ? growth(old.average, board.average) : null;
  const others = peers.map(p => { const l = p.ref.pay.filter(x => !x.forecast && x.year === year && /Diretoria/.test(x.body)); return l[0] && { p, average: l[0].average }; }).filter(Boolean), mid = others.length >= 4 ? median(others.map(o => o.average)) : null;
  const lead = board ? `Em ${year}, cada diretor custou em média ${reais(board.average)} à companhia${g !== null ? `, ${change(g)} em um ano` : ''}.${council ? ` No conselho de administração, a média foi de ${reais(council.average)}.` : ''}` : `Quanto a companhia declarou pagar em média aos seus administradores em ${year}.`;
  const parts = p => { const l = [['fixa', p.fixed], ['bônus e participação nos resultados', p.variable], ['baseada em ações', p.shares]].filter(x => x[1] > 0 && x[1] <= p.total); return l.map(([n, v]) => `${pct(v / p.total * 100, 0)} ${n}`).join(', '); };
  const body = `${section(`Média por membro em ${year}`, `<div class="numeros">${now.map(p => `<p><b>${reais(p.average)}</b>${esc(p.body)}, ${num(p.members, p.members % 1 ? 1 : 0)} ${p.members === 1 ? 'membro remunerado' : 'membros remunerados'}</p>`).join('')}</div>${board && parts(board) ? `<p>Composição na diretoria: ${parts(board)}. O restante reúne benefícios, encargos e outras verbas.</p>` : ''}${mid ? `<p>Entre ${others.length} empresas do mesmo setor, a mediana da diretoria é de ${reais(mid)} por membro.</p>` : ''}`)}
${section('Ano a ano', table(['Ano', 'Órgão', 'Total do órgão', 'Membros remunerados', 'Média por membro'], [...c.ref.pay].sort((a, b) => b.year.localeCompare(a.year) || b.average - a.average).map(p => [p.year + (p.forecast ? ' (previsto)' : ''), esc(p.body), reais(p.total), num(p.members, 1), reais(p.average)]), 'dois') + `<p>A média é o total declarado para o órgão dividido pelo número médio de membros remunerados no ano. Ela não é o salário de uma pessoa: inclui bônus, ações e, às vezes, valores pagos a quem já saiu. As linhas marcadas como previstas são estimativas da própria companhia para o exercício em curso.</p>` + SOURCE.fre, { cls: 'areia' })}
${section('O que isso tem a ver com compras e vendas de ações?', `<p>Quando parte do pagamento vem em ações, o diretor acumula ações da empresa e pode vender uma parte para pagar impostos ou diversificar o patrimônio. Uma venda nesse contexto não revela, sozinha, falta de confiança. Compare com o <a href="/empresa/${c.id}">histórico de operações ${esc(of(c.short))}</a> e leia <a href="/guia/como-ler-uma-venda">como interpretar uma venda</a>.</p>`)}
${others.length ? section('No mesmo setor', cards(others.sort((a, b) => b.average - a.average).slice(0, 8).map(o => ({ url: '/remuneracao/' + o.p.id, name: o.p.short, text: `${reais(o.average)} por diretor` }))) + '<p><a class="botao" href="/ranking/diretorias-mais-bem-pagas">Ver o ranking completo</a></p>', { cls: 'areia' }) : ''}`;
  return shell(c, 'remuneracao', { title: `Quanto ganha um diretor ${of(c.short)}? Remuneração média`, description: `${lead} Médias da diretoria e do conselho, ano a ano, segundo o formulário de referência da CVM.`, hero: cover(`Quanto ganham os administradores ${esc(of(c.short))}`, lead, photo), body });
}

const newsList = list => `<ul class="avisos">${list.map(n => `<li><time datetime="${n.date}">${fullDay(n.date)}</time><div><a href="${esc(n.url)}">${esc(n.text)}</a><small>${n.company ? `<a href="/comunicados/${n.company.id}">${esc(n.company.short)}</a>, ${lower(NEWS[n.kind])}` : NEWS[n.kind]}</small></div></li>`).join('')}</ul>`;
export { newsList };
export function newsPage(c, photo) {
  const count = Object.keys(NEWS).map(k => [NEWS[k], c.news.filter(n => n.kind === k).length]).filter(x => x[1]), last = c.news[0];
  const body = `${section('Os mais recentes', newsList(c.news.slice(0, 40)) + '<p class="nota">Títulos escritos pela própria companhia. Cada link abre o documento original no sistema da CVM.</p>')}
${section('Fato relevante, comunicado ou aviso?', `<div class="como"><div>${icon('sol')}<h3>Fato relevante</h3><p>É o que pode mexer com o preço das ações ou com a decisão de comprar e vender: uma fusão, uma oferta, uma mudança de controle. A divulgação é obrigatória.</p></div><div>${icon('documento')}<h3>Comunicado ao mercado</h3><p>Informa algo útil, mas que a companhia não considera capaz de influenciar o preço: uma apresentação, uma resposta à CVM ou à B3.</p></div><div>${icon('calendario')}<h3>Aviso aos acionistas</h3><p>Fala com quem já tem ações: dividendos, juros sobre capital próprio, direito de subscrição e datas importantes.</p></div></div>`, { cls: 'areia' })}
${section('Compare com os insiders', `<p>Alguém de dentro negociou perto de um anúncio? As datas estão na <a href="/empresa/${c.id}">página de operações ${esc(of(c.short))}</a>. Uma coincidência de datas não prova nada: leia antes o guia sobre o <a href="/guia/periodo-vedado">período vedado</a>.</p>`)}`;
  return shell(c, 'comunicados', { title: `Fatos relevantes e comunicados ${of(c.short)}${codes(c)}`, description: `Os últimos fatos relevantes, comunicados e avisos aos acionistas ${of(c.short)}, com link para o documento oficial. Mais recente: ${fullDay(last.date)}.`,
    hero: cover(`Fatos relevantes e comunicados ${esc(of(c.short))}`, `${c.news.length} documentos desde ${monthYear(c.news.at(-1).date)}: ${count.map(([n, v]) => `${v} em "${lower(n)}"`).join(', ')}. O último é de ${fullDay(last.date)}.`, photo), body });
}

// Classements : chaque entrée décrit une question réelle, la liste et la façon de la lire.
// Les émetteurs étrangers (BDR) ont leur page, mais ne sont pas classés avec les sociétés brésiliennes.
const FOREIGN = /\bN\.?V\.?$|\bLTD\.?$|\bPLC\b|\bINC\.?$|^BANCO SANTANDER S/i;
export function rankings(list0, month) {
  const companies = list0.filter(c => !FOREIGN.test(c.name));
  const from = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`, link = c => `<a href="/empresa/${c.id}">${esc(c.short)}</a>`, to = (k, c, t) => has[k](c) ? `<a href="/${k}/${c.id}">${t}</a>` : t;
  const counts = new Map(); for (const c of companies) for (const a of c.accounts) if (a.profit !== undefined && a.end.endsWith('12-31')) counts.set(a.end.slice(0, 4), (counts.get(a.end.slice(0, 4)) || 0) + 1);
  const year = [...counts.keys()].sort().filter(y => counts.get(y) >= 100).at(-1), acc = c => c.accounts.find(a => a.end === year + '-12-31');
  const flow = (c, bodies) => { const l = c.groups.filter(g => g.month > from && g.month <= month && (!bodies || bodies.includes(g.body))); return { bought: l.reduce((t, g) => t + g.bought, 0), sold: l.reduce((t, g) => t + g.sold, 0) }; };
  const payYear = [...new Set(companies.flatMap(c => c.ref?.pay.filter(p => !p.forecast).map(p => p.year) || []))].sort().at(-1), pay = (c, re) => c.ref?.pay.find(p => !p.forecast && p.year === payYear && re.test(p.body));
  const top = (value, cells, size = 50, asc = false) => companies.map(c => [c, value(c)]).filter(x => x[1]).sort((a, b) => asc ? a[1] - b[1] : b[1] - a[1]).slice(0, size).map(([c, v], i) => [`${i + 1}. ${link(c)}`, ...cells(c, v)]);
  const list = [];
  const add = (id, ic, title, lead, how, head, rows) => rows.length >= 10 && list.push({ id, icon: ic, title, lead, how, head: ['Empresa', ...head], rows });
  const months24 = `${Number(month.slice(0, 4)) - 2}${month.slice(4)}`;
  if (year) {
    add('maiores-lucros', 'sol', `As empresas com os maiores lucros da bolsa em ${year}`, `Quem mais lucrou em ${year}, com a receita e o retorno sobre o patrimônio.`, 'Um lucro grande depende do tamanho da empresa. O retorno sobre o patrimônio ajuda a comparar empresas de portes diferentes. Resultados excepcionais, como a venda de um negócio, também entram na conta.', ['Lucro', 'Receita', 'Retorno sobre o patrimônio'], top(c => Math.max(acc(c)?.profit || 0, 0), (c, v) => { const a = acc(c); return [to('resultados', c, reais(v)), a.revenue > 0 ? reais(a.revenue) : '', a.equity > 0 ? pct(v / a.equity * 100) : '']; }));
    add('maiores-prejuizos', 'venda', `As empresas com os maiores prejuízos da bolsa em ${year}`, `Onde ${year} terminou no vermelho, e quanto patrimônio restava.`, 'Um prejuízo pode vir da operação, dos juros da dívida ou de uma baixa contábil sem saída de caixa. Olhe se ele se repete de um ano para o outro.', ['Prejuízo', 'Receita', 'Patrimônio líquido'], top(c => Math.max(-(acc(c)?.profit || 0), 0), (c, v) => { const a = acc(c); return [to('resultados', c, reais(v)), a.revenue > 0 ? reais(a.revenue) : '', a.equity === undefined ? '' : signed(a.equity)]; }));
    add('maiores-receitas', 'comercio', `As maiores empresas da bolsa por receita em ${year}`, `O tamanho das companhias medido pelo que elas faturam.`, 'Bancos e seguradoras usam outro plano de contas: a receita deles não se compara diretamente com a da indústria ou do varejo.', ['Receita', 'Resultado'], top(c => acc(c)?.revenue > 0 ? acc(c).revenue : 0, (c, v) => [to('resultados', c, reais(v)), result(acc(c).profit)]));
  }
  add('insiders-que-mais-compram', 'compra', 'As ações que os insiders mais compram', `Saldo de compras nos 12 meses até ${monthYear(month)}, somando controladores, conselheiros e diretores.`, 'O valor é dominado pelos controladores, que às vezes compram em ofertas ou reorganizações. Veja também o ranking só com diretores.', ['Saldo de compras', 'Compras', 'Vendas'], top(c => { const f = flow(c); return Math.max(f.bought - f.sold, 0); }, (c, v) => { const f = flow(c); return [reais(v), reais(f.bought), f.sold ? reais(f.sold) : '0']; }));
  add('insiders-que-mais-vendem', 'venda', 'As ações que os insiders mais vendem', `Saldo de vendas nos 12 meses até ${monthYear(month)}, com ofertas públicas incluídas.`, 'Uma única oferta pública do controlador pode colocar uma empresa no topo. Isso não significa que os diretores estejam vendendo.', ['Saldo de vendas', 'Vendas', 'Compras'], top(c => { const f = flow(c); return Math.max(f.sold - f.bought, 0); }, (c, v) => { const f = flow(c); return [reais(v), reais(f.sold), f.bought ? reais(f.bought) : '0']; }));
  add('diretores-que-mais-compram', 'pessoas', 'Onde os diretores mais compram ações da própria empresa', `Só a diretoria, sem os controladores, nos 12 meses até ${monthYear(month)}.`, 'Diretores conhecem o dia a dia do negócio, e em geral compram valores menores que os controladores. Compras feitas em vários meses dizem mais do que uma só.', ['Compras da diretoria', 'Vendas da diretoria'], top(c => flow(c, ['Diretor']).bought, (c, v) => { const f = flow(c, ['Diretor']); return [reais(v), f.sold ? reais(f.sold) : '0']; }));
  add('compras-recorrentes', 'calendario', 'As empresas em que os insiders compram com mais frequência', `Em quantos dos 24 meses até ${monthYear(month)} houve ao menos uma compra declarada.`, 'A frequência revela hábito, não urgência. Planos de investimento programados podem gerar compras todos os meses.', ['Meses com compra', 'Total comprado'], top(c => new Set(c.groups.filter(g => g.month > months24 && g.month <= month && g.bought).map(g => g.month)).size, (c, v) => [`${v} de 24`, reais(c.groups.filter(g => g.month > months24 && g.month <= month).reduce((t, g) => t + g.bought, 0))]));
  add('empresas-com-mais-acionistas', 'pessoas', 'As empresas com mais acionistas pessoas físicas', 'As ações mais presentes no bolso dos brasileiros, segundo o formulário de referência.', 'Muitos acionistas significam ações conhecidas e fáceis de negociar, não necessariamente boas compras.', ['Pessoas físicas', 'Institucionais', 'Em circulação'], top(c => c.ref?.base?.people, (c, v) => [to('acionistas', c, num(v)), num(c.ref.base.funds), c.ref.base.free ? pct(c.ref.base.free) : '']));
  add('maior-free-float', 'equilibrio', 'As empresas com mais ações em circulação', 'A parte do capital que não está com o controle, a administração ou a tesouraria. Só empresas com mil ou mais acionistas pessoas físicas.', 'Um free float alto costuma indicar capital pulverizado, sem dono único. Um percentual baixo significa menos ações disponíveis no mercado.', ['Free float', 'Acionistas pessoas físicas'], top(c => c.tickers.length && c.ref?.base?.people >= 1000 ? c.ref.base.free : 0, (c, v) => [to('acionistas', c, pct(v, 2)), num(c.ref.base.people)]));
  if (payYear) {
    add('diretorias-mais-bem-pagas', 'imposto', `As diretorias mais bem pagas da bolsa em ${payYear}`, `Remuneração média por diretor em ${payYear}, com salário, bônus e ações.`, 'A média pode subir por causa de um bônus de saída, de um plano de ações ou de uma diretoria pequena. Ela não é o salário de uma pessoa.', ['Média por diretor', 'Diretores remunerados', 'Total da diretoria'], top(c => pay(c, /Diretoria/)?.average, (c, v) => { const p = pay(c, /Diretoria/); return [to('remuneracao', c, reais(v)), num(p.members, 1), reais(p.total)]; }));
    add('conselhos-mais-bem-pagos', 'grupo', `Os conselhos de administração mais bem pagos em ${payYear}`, `Remuneração média por conselheiro em ${payYear}.`, 'Em algumas empresas o presidente do conselho é também o fundador e recebe muito mais que os colegas, o que puxa a média.', ['Média por conselheiro', 'Conselheiros remunerados', 'Total do conselho'], top(c => pay(c, /^Conselho de Administração$/)?.average, (c, v) => { const p = pay(c, /^Conselho de Administração$/); return [to('remuneracao', c, reais(v)), num(p.members, 1), reais(p.total)]; }));
  }
  add('mulheres-no-conselho', 'pessoas', 'Mulheres no conselho: as empresas mais avançadas da bolsa', 'Proporção de mulheres entre os membros efetivos do conselho de administração.', 'Os números vêm da autodeclaração dos membros. Entram só os conselhos com pelo menos cinco membros em que todos responderam.', ['Mulheres', 'Cadeiras', 'Proporção'], top(c => { const w = c.ref?.women; return w && w.all >= 5 && !w.silent ? w.women / w.all : 0; }, (c, v) => [num(c.ref.women.women), num(c.ref.women.all), pct(v * 100, 0)]));
  return list;
}
export function rankingPage(r, all, total, month) {
  return layout({ path: '/ranking/' + r.id, title: r.title, description: `${r.lead} Ranking calculado a partir dos documentos entregues à CVM.`, crumbs: [['/rankings', 'Rankings']], hero: cover(esc(r.title), esc(r.lead), 'paulista'),
    body: section('', table(r.head, r.rows, 'ordem') + `<p class="nota">Entre as ${total} empresas acompanhadas pelo Webjornal, que são as que tiveram ao menos uma compra ou venda de insiders desde dezembro de 2018. Dados da CVM disponíveis até ${monthYear(month)} para as operações.</p>`)
      + section('Como ler este ranking', `<p class="abre">${esc(r.how)}</p><p>O ranking não é uma lista de compra. Clique no nome de uma empresa para ver o histórico, o grupo de cada operação e os documentos oficiais.</p>`, { cls: 'areia' })
      + section('Outros rankings', cards(all.filter(x => x !== r).slice(0, 8).map(x => ({ url: '/ranking/' + x.id, icon: x.icon, name: x.title })))) });
}
export const rankingIndex = all => layout({ path: '/rankings', title: 'Rankings da bolsa: lucros, insiders, acionistas e salários', description: `${all.length} rankings das empresas brasileiras, calculados a partir dos documentos oficiais da CVM e atualizados automaticamente.`,
  hero: cover('A bolsa brasileira em rankings', 'Uma pergunta por página, com a fonte oficial e a explicação de como ler.', 'paulista'), body: section('', cards(all.map(r => ({ url: '/ranking/' + r.id, icon: r.icon, name: r.title, text: esc(r.lead) })))) });

const TERMS = [
  ['Ação ordinária (ON)', 'Ação que dá direito a voto nas assembleias. Na B3, os códigos terminam em 3, como VALE3.'],
  ['Ação preferencial (PN)', 'Ação em regra sem voto, mas com alguma vantagem, como prioridade no recebimento de dividendos. Os códigos costumam terminar em 4, 5 ou 6.'],
  ['Acionista controlador', 'Pessoa ou grupo que decide os rumos da companhia, por ter votos suficientes para eleger a maioria dos administradores.'],
  ['Acordo de acionistas', 'Contrato em que sócios combinam como votar ou a quem oferecer as ações primeiro.'],
  ['ADR', 'Recibo negociado nos Estados Unidos que representa ações de uma empresa estrangeira.'],
  ['Assembleia geral', 'Reunião em que os acionistas aprovam as contas, elegem conselheiros e decidem mudanças importantes.'],
  ['B3', 'A bolsa de valores brasileira, com sede em São Paulo.'],
  ['Bonificação', 'Distribuição gratuita de novas ações a quem já é acionista. Aumenta a quantidade, não o valor total.'],
  ['Capital social', 'Valor que os sócios colocaram na empresa em troca de ações.'],
  ['Comunicado ao mercado', 'Documento com informação útil que a companhia não considera capaz de influenciar o preço das ações.'],
  ['Conselho de administração', 'Grupo eleito pelos acionistas que define a estratégia e escolhe a diretoria.'],
  ['Conselho fiscal', 'Grupo que fiscaliza as contas e os atos dos administradores em nome dos acionistas.'],
  ['CVM', 'Comissão de Valores Mobiliários, a autarquia federal que regula e fiscaliza o mercado de capitais no Brasil.'],
  ['Desdobramento', 'Divisão de cada ação em várias, sem mudar o valor total do investimento. O contrário é o grupamento.'],
  ['DFP', 'Demonstrações financeiras padronizadas: as contas anuais que a companhia entrega à CVM.'],
  ['Diretoria', 'Executivos que administram a empresa no dia a dia.'],
  ['Dividendo', 'Parte do lucro distribuída aos acionistas em dinheiro.'],
  ['Fato relevante', 'Informação capaz de influenciar o preço das ações ou a decisão dos investidores. Deve ser divulgada a todos ao mesmo tempo.'],
  ['Formulário 4', 'Declaração entregue à SEC, nos Estados Unidos, com as compras e vendas de ações feitas por diretores e conselheiros.'],
  ['Formulário de referência', 'Documento que a companhia mantém atualizado na CVM com atividades, riscos, acionistas, administradores e remuneração.'],
  ['Free float', 'Percentual de ações em circulação no mercado, fora do controle, da administração e da tesouraria.'],
  ['Governança corporativa', 'Regras que organizam a relação entre acionistas, conselho e diretoria.'],
  ['Informação privilegiada', 'Informação relevante ainda não divulgada. Usá-la para obter vantagem ao negociar é proibido.'],
  ['Insider', 'Pessoa com acesso à empresa por dentro: controlador, conselheiro, diretor ou alguém ligado a eles.'],
  ['ITR', 'Informações trimestrais que a companhia entrega à CVM nos três primeiros trimestres do ano.'],
  ['Juros sobre capital próprio (JCP)', 'Forma de remunerar acionistas que a empresa registra como despesa, com tratamento tributário diferente do dividendo.'],
  ['Margem líquida', 'Quanto do faturamento vira lucro, em percentual.'],
  ['Novo Mercado', 'Segmento da B3 com exigências mais altas de governança, em que a empresa só pode ter ações ordinárias.'],
  ['Oferta pública de ações', 'Venda de ações a investidores em geral. É primária quando o dinheiro vai para a empresa e secundária quando vai para quem vende.'],
  ['Patrimônio líquido', 'O que sobra para os acionistas depois de descontar todas as obrigações dos bens e direitos.'],
  ['Período vedado', 'Janela em que insiders não podem negociar, como os 15 dias antes da divulgação de resultados.'],
  ['Retorno sobre o patrimônio (ROE)', 'Lucro dividido pelo patrimônio líquido. Mostra quanto a empresa rende para o dinheiro dos sócios.'],
  ['SEC', 'O órgão que regula o mercado de capitais nos Estados Unidos.'],
  ['Tesouraria', 'Ações da própria empresa que ela recomprou e ainda não cancelou nem revendeu.'],
  ['Units', 'Pacotes que reúnem mais de um tipo de ação, negociados com código terminado em 11.'],
  ['Volume', 'Valor total de uma operação: a quantidade multiplicada pelo preço.'],
];
export const glossary = () => layout({ path: '/glossario', title: 'Glossário da bolsa: termos explicados em uma frase', description: `${TERMS.length} termos do mercado de ações explicados sem jargão: free float, fato relevante, período vedado, ROE, units e mais.`,
  crumbs: [['/guias', 'Guias']], hero: cover('O vocabulário da bolsa, sem complicação', `${TERMS.length} termos que aparecem nas nossas páginas, cada um em uma ou duas frases.`, 'patio'),
  data: [{ '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Glossário do Webjornal', inLanguage: 'pt-BR', hasDefinedTerm: TERMS.map(([name, description]) => ({ '@type': 'DefinedTerm', name, description })) }],
  body: section('', `<dl class="termos">${TERMS.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl><p class="nota">Definições simplificadas para leitura. As normas da CVM e da B3 prevalecem.</p>`) });

const tiny = v => v && v < 0.001 ? 'menos de 0,001%' : pct(v, v < 0.1 && v ? 3 : 2);
// Lecture chiffrée de l'activité d'une société, en phrases, à partir des seules déclarations.
export function reading(c, month) {
  const shift = (m, n) => { const d = Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1 + n; return `${Math.floor(d / 12)}-${String(d % 12 + 1).padStart(2, '0')}`; };
  const span = (a, b) => c.groups.filter(g => g.month > a && g.month <= b), sum = (l, k) => l.reduce((t, g) => t + g[k], 0);
  const m12 = shift(month, -12), m24 = shift(month, -24), now = span(m12, month), prev = span(m12 && m24, m12), out = [];
  const [b, s, pb, ps] = [sum(now, 'bought'), sum(now, 'sold'), sum(prev, 'bought'), sum(prev, 'sold')], side = (x, y) => x || y ? `${x ? reais(x) : 'nada'} em compras e ${y ? reais(y) : 'nada'} em vendas` : 'nenhuma operação com valor';
  out.push(['calendario', 'O ano contra o ano anterior', `Os 12 meses até ${monthYear(month)} somam ${side(b, s)}. Nos 12 meses anteriores foram ${side(pb, ps)}.`]);
  const last24 = span(m24, month), nb = new Set(last24.filter(g => g.bought).map(g => g.month)).size, ns = new Set(last24.filter(g => g.sold).map(g => g.month)).size;
  out.push(['sol', 'Com que frequência', nb || ns ? `Nos últimos 24 meses, houve compras em ${nb} ${nb === 1 ? 'mês' : 'meses'} e vendas em ${ns}.` : 'Nenhuma compra ou venda nos últimos 24 meses.']);
  const best = (k) => c.groups.filter(g => g[k] > 0).sort((x, y) => y[k] - x[k])[0], bb = best('bought'), bs = best('sold');
  const who = g => lower(NAMES[g.body] || g.body);
  if (bb || bs) out.push(['lupa', 'Os meses mais fortes', [bb && `A maior compra mensal foi de ${reais(bb.bought)}, por ${who(bb)}, em <a href="/mes/${bb.month}">${monthYear(bb.month)}</a>.`, bs && `A maior venda foi de ${reais(bs.sold)}, por ${who(bs)}, em <a href="/mes/${bs.month}">${monthYear(bs.month)}</a>.`].filter(Boolean).join(' ')]);
  const buys = c.groups.filter(g => g.body === 'Diretor').flatMap(g => g.ops.filter(o => o.sens > 0 && o.quantity)).sort((x, y) => y.date.localeCompare(x.date))[0];
  out.push(['pessoas', 'A última compra da diretoria', buys ? `Foi em ${fullDay(buys.date)}: ${num(buys.quantity)} ${buys.quantity === 1 ? 'título' : 'títulos'}${buys.price && !buys.suspect ? ` a R$ ${num(buys.price, 2)}` : ''}. O formulário não diz qual diretor comprou.` : 'Nenhuma compra à vista de diretores desde dezembro de 2018.']);
  const total = c.ref?.shares?.total, q = sens => now.flatMap(g => g.ops).filter(o => o.sens === sens && !o.suspect).reduce((t, o) => t + o.quantity, 0), part = [q(1), q(-1)].map(x => x / total * 100);
  if (total && part[0] + part[1] > 0.001 && part.every(x => x < 100)) out.push(['equilibrio', 'O peso no capital', `Em quantidade, as compras do último ano equivalem a ${tiny(part[0])} das ações da companhia, e as vendas a ${tiny(part[1])}.`]);
  const other = (c.other || []).filter(o => o.month > m12 && o.month <= month), kinds = new Map(); for (const o of other) kinds.set(o.kind, (kinds.get(o.kind) || 0) + o.count);
  if (kinds.size) out.push(['documento', 'O que ficou fora da conta', `No mesmo período, os formulários registram também: ${[...kinds].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, n]) => `${esc(lower(k))} (${n})`).join(', ')}. Não são compras nem vendas à vista, por isso não entram nos totais.`]);
  return out;
}
export { artigo };
