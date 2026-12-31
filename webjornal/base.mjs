// Gabarit commun : tête, navigation, pied de page et petits composants.
import { icon, wave } from './icones.mjs';
import { of } from './nomes.mjs';
import { capital, day, esc, fullDay, json, money, num } from './formatos.mjs';

export const SITE = 'https://www.webjornal.com';
// Version des fichiers de style et de script, fixée par gerar.mjs pour contourner le cache après un changement.
export const assets = { v: '1' };
const NAV = [['/empresas', 'Empresas'], ['/setores', 'Setores'], ['/meses', 'Mês a mês'], ['/rankings', 'Rankings'], ['/guias', 'Guias']];
// Pied de page : quatre colonnes. Les pages juridiques sont décrites dans legal.mjs.
const FOOTER = [['Explorar', [...NAV.slice(0, 4), ['/pessoas', 'Declarações com nome'], ['/fatos-relevantes', 'Fatos relevantes'], ['/estudos', 'Estudos'], ['/estudos/concentracao', 'Concentração de compras e vendas'], ['/mapa-do-site', 'Mapa do site']]],
  ['Entender', [['/guias', 'Guias'], ['/glossario', 'Glossário'], ['/sobre', 'Quem somos'], ['/metodologia', 'Metodologia'], ['/fontes-e-licencas', 'Fontes e licenças'], ['/politica-editorial', 'Política editorial'], ['/automacao-e-ia', 'Automação e IA'], ['/publicidade-e-conflitos', 'Publicidade e conflitos']]],
  ['Ajuda', [['/imprensa', 'Sala de imprensa'], ['/contato', 'Contato'], ['/correcoes', 'Correções'], ['/direito-de-resposta', 'Direito de resposta'], ['/acessibilidade', 'Acessibilidade'], ['/seguranca', 'Segurança']]],
  ['Legal', [['/aviso-legal', 'Aviso ao investidor'], ['/termos-de-uso', 'Termos de uso'], ['/privacidade', 'Privacidade'], ['/seus-direitos', 'Seus direitos (LGPD)'], ['/cookies', 'Cookies'], ['/propriedade-intelectual', 'Propriedade intelectual'], ['/creditos', 'Créditos de imagens']]]];

const PUBLISHER = { '@type': 'Organization', '@id': SITE + '/sobre#webjornal', name: 'Webjornal', url: SITE + '/sobre', parentOrganization: { '@type': 'Organization', name: 'DeepSci Labs LLC' } };
const CVM = 'https://dados.cvm.gov.br/dataset/cia_aberta-doc-';
const SOURCES = {
  empresa: [['CVM: negociações e posições (VLMO)', CVM + 'vlmo']],
  setor: [['CVM: negociações e posições (VLMO)', CVM + 'vlmo'], ['CVM: demonstrações financeiras (DFP)', CVM + 'dfp']],
  mes: [['CVM: negociações e posições (VLMO)', CVM + 'vlmo']],
  ano: [['CVM: negociações e posições (VLMO)', CVM + 'vlmo']],
  grupo: [['CVM: negociações e posições (VLMO)', CVM + 'vlmo']],
  pessoa: [['SEC EDGAR: declarações públicas', 'https://www.sec.gov/edgar/search/']],
  resultados: [['CVM: demonstrações financeiras (DFP)', CVM + 'dfp'], ['CVM: informações trimestrais (ITR)', CVM + 'itr']],
  acionistas: [['CVM: formulário de referência (FRE)', CVM + 'fre']],
  remuneracao: [['CVM: formulário de referência (FRE)', CVM + 'fre']],
  comunicados: [['CVM: informações periódicas e eventuais (IPE)', CVM + 'ipe']],
  estudos: [['CVM: negociações e posições (VLMO)', CVM + 'vlmo']],
};
export function layout({ path, title, description, body, crumbs = [], hero = '', index = true, data = [], about = null }) {
  const sources = SOURCES[path.split('/')[1]] || [];
  const ld = [...data];
  if (index) ld.push({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': SITE + path + '#page',
    url: SITE + path, name: title, description, inLanguage: 'pt-BR', publisher: PUBLISHER,
    ...(about ? { about } : {}), ...(sources.length ? { citation: sources.map(([name, url]) => ({ '@type': 'CreativeWork', name, url })) } : {}) });
  const evidence = sources.length ? section('Fontes e como citar', '<p>Fonte dos dados principais desta página: ' + sources.map(([name, url]) => '<a href="' + esc(url) + '">' + esc(name) + '</a>').join('; ') + '. Cite Webjornal, o período de referência e o <a href="' + SITE + path + '">endereço permanente desta página</a>. Consulte os documentos específicos quando disponíveis.</p><p><a href="/metodologia">Metodologia e limites</a> · <a href="/fontes-e-licencas">Fontes e licenças</a> · <a href="/correcoes">Solicitar correção</a></p>') : '';
  if (crumbs.length) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [['/', 'Início'], ...crumbs, [path, title]].map(([url, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Webjornal</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${SITE}${path}">${index ? '' : '<meta name="robots" content="noindex,follow">'}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:locale" content="pt_BR"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/midia/cartao.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#07382f">
<link rel="alternate" type="application/rss+xml" title="Webjornal" href="/feed.xml"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2307382f'/%3E%3Cpath d='M4 12q6-7 12 0t12 0M4 21q6-7 12 0t12 0' fill='none' stroke='%23f7c331' stroke-width='3.500'/%3E%3C/svg%3E">
<link rel="preload" href="/midia/titulo.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/estilo.css?v=${assets.v}"><script src="/webjornal.js?v=${assets.v}" defer></script>${ld.map(d => `<script type="application/ld+json">${json(d)}</script>`).join('')}</head>
<body${hero ? ' class="com-capa"' : ''}><a class="pular" href="#conteudo">Ir para o conteúdo</a><header class="topo"><a class="logo" href="/">webjornal</a><nav aria-label="Principal">${NAV.map(([url, name]) => `<a href="${url}"${path === url ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav></header>
${hero}<main id="conteudo">${crumbs.length ? `<nav class="trilha" aria-label="Caminho"><p class="in"><a href="/">Início</a>${crumbs.map(([url, name]) => ` <span>/</span> <a href="${url}">${esc(name)}</a>`).join('')}</p></nav>` : ''}${body}${evidence}</main>
${wave('rodape-onda')}<footer><div class="in"><div><p class="logo">webjornal</p><p>Quem compra e quem vende por dentro das empresas brasileiras, a partir de documentos oficiais.</p></div><nav aria-label="Rodapé">${FOOTER.map(([title, links]) => `<div><h2>${title}</h2>${links.map(([url, name]) => `<a href="${url}">${name}</a>`).join('')}</div>`).join('')}</nav><p class="fonte">© 2026 DeepSci Labs LLC. Fontes: <a href="https://dados.cvm.gov.br/">CVM, Portal Dados Abertos</a> (licença <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>, seleção e cálculos do Webjornal, <a href="/dados.json">base derivada sob a mesma licença</a>), e SEC EDGAR, formulários 4. <a href="/aviso-legal">Informação, não recomendação de investimento</a>.</p></div></footer></body></html>`;
}

// Bandeau des pages intérieures : photo d'ambiance, jamais liée à une personne citée.
export const cover = (h1, lead, photo = 'folhas', extra = '') => `<div class="capa capa-${photo}"><div class="in"><h1>${h1}</h1>${lead ? `<p>${lead}</p>` : ''}${extra}</div>${wave()}</div>`;
export const section = (title, content, { cls = '', id = '', lead = '' } = {}) => `<section class="faixa ${cls}"${id ? ` id="${id}"` : ''}><div class="in">${title ? `<h2>${title}</h2>` : ''}${lead ? `<p class="abre">${lead}</p>` : ''}${content}</div></section>`;
export const table = (head, rows, cls = '') => `<div class="rolagem"><table class="${cls}"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const netCell = v => `<span class="${v > 0 ? 'b' : v < 0 ? 'v' : ''}">${v > 0 ? 'Comprou' : v < 0 ? 'Vendeu' : 'Saldo'} R$\u00a0${money(Math.abs(v))}</span>`;

// Barres opposées : ventes à gauche, achats à droite, même échelle.
export function balance(rows) {
  const max = Math.max(...rows.flatMap(r => [r.bought, r.sold]), 1), w = v => v ? Math.max(1, Math.round(v / max * 100)) : 0;
  return `<div class="saldo" role="table" aria-label="Vendas e compras"><div class="saldo-topo" role="row"><span role="columnheader">Vendas</span><span role="columnheader"></span><span role="columnheader">Compras</span></div>${rows.map(r => `<div class="saldo-linha" role="row"><span class="lado esq" role="cell"><b>${r.sold ? 'R$\u00a0' + money(r.sold) : 'nenhuma'}</b><i class="w${w(r.sold)}"></i></span><span class="meio" role="rowheader">${r.url ? `<a href="${r.url}">${esc(r.label)}</a>` : esc(r.label)}</span><span class="lado dir" role="cell"><i class="w${w(r.bought)}"></i><b>${r.bought ? 'R$\u00a0' + money(r.bought) : 'nenhuma'}</b></span></div>`).join('')}</div>`;
}

const amount = t => t.value === null ? 'valor em verificação'
  : t.currency ? (t.currency === 'USD' ? 'US$' : 'R$') + '\u00a0' + money(t.value) : money(t.value) + '*';
export function tradeList(trades, link = {}) {
  const star = trades.some(t => t.value !== null && !t.currency);
  return `<ul class="negocios">${trades.map(t => {
    const when = t.from === t.to ? `em ${day(t.to)}` : `de ${day(t.from)} a ${day(t.to)}`;
    const extra = [t.trades > 1 && `${t.trades} negócios`, t.plan && 'plano programado', t.indirect && 'participação indireta', t.corrected && 'declaração retificada'].filter(Boolean);
    const [p, c] = [link.person?.(t), link.company?.(t)], a = (url, text) => url ? `<a href="${url}">${esc(text)}</a>` : esc(text);
    return `<li class="${t.sens > 0 ? 'b' : 'v'}">${icon(t.sens > 0 ? 'compra' : 'venda')}<div><p><strong>${a(p, t.owner)}</strong> ${t.sens > 0 ? 'comprou' : 'vendeu'} ações ${of(t.company).slice(0, 3)}${a(c, t.company)}</p><small>${esc(capital(t.role))}. ${num(t.shares)} títulos ${when}${extra.length ? ', ' + extra.join(', ') : ''}. <a href="${esc(t.url)}">Declaração de ${fullDay(t.filed)}</a></small></div><span class="valor">${amount(t)}</span></li>`;
  }).join('')}</ul>${star ? '<p class="nota">* O formulário não indica a moeda do valor.</p>' : ''}`;
}
export const cards = list => `<ul class="atalhos">${list.map(c => `<li><a href="${c.url}">${c.icon ? icon(c.icon) : ''}<strong>${esc(c.name)}</strong>${c.text ? `<small>${c.text}</small>` : ''}</a></li>`).join('')}</ul>`;
