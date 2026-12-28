// Worker Cloudflare « webjornal » : sert les pages générées sur la branche « webjornal-site » et reçoit le formulaire de contact.
// Offre gratuite : aucun calcul ici, seulement un relais avec cache, une copie de secours de 7 jours et une petite boîte aux lettres.
const SOURCE = 'https://raw.githubusercontent.com/actualitesfoff/actualites-fr/webjornal-site/';
const HOST = 'www.webjornal.com';
// Clé publique IndexNow : elle prouve seulement que le site accepte d'être signalé à Bing et aux moteurs associés.
export const INDEXNOW_KEY = '5d1c7e0b94a24f6f8a3e2b7c61f0d9a8';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', xml: 'application/xml; charset=utf-8', txt: 'text/plain; charset=utf-8',
  webp: 'image/webp', jpg: 'image/jpeg', mp4: 'video/mp4', woff2: 'font/woff2' };
const SECURITY = {
  'content-security-policy': "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; media-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000',
};
export function fileFor(path) {
  if (path === '/') return 'index.html';
  if (/^\/midia\/[a-z-]{1,40}\.(webp|jpg|mp4|woff2)$/.test(path)) return path.slice(1);
  if (/^\/[a-z-]{2,40}(\/[a-z0-9-]{1,120})?$/.test(path)) return path.slice(1) + '.html';
  if (path === '/.well-known/security.txt') return 'security.txt';
  return ['/estilo.css', '/webjornal.js', '/dados.json', '/robots.txt', '/sitemap.xml', '/feed.xml', '/llms.txt'].includes(path) ? path.slice(1) : null;
}
// Safari ne lit une vidéo que si le serveur accepte les lectures partielles.
export function slice(bytes, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || ''), size = bytes.byteLength;
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end) return { status: 416, body: null, headers: { 'content-range': `bytes */${size}` } };
  return { status: 206, body: bytes.slice(start, end + 1), headers: { 'content-range': `bytes ${start}-${end}/${size}` } };
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const PRIVATE = { 'content-type': TYPES.html, 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...SECURITY };
const page = (status, title, text = '', link = '<a class="botao" href="/empresas">Procurar uma empresa</a>') => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Webjornal</title><link rel="stylesheet" href="/estilo.css"><header class="topo"><a class="logo" href="/">webjornal</a></header><main class="faixa"><div class="in"><h1>${title}</h1>${text}<p>${link}</p></div></main></html>`, { status, headers: PRIVATE });

export const SUBJECTS = { correcao: 'Correção de um dado', resposta: 'Direito de resposta', privacidade: 'Privacidade e dados pessoais', autoral: 'Direitos autorais', seguranca: 'Segurança do site', acessibilidade: 'Acessibilidade', imprensa: 'Imprensa', parceria: 'Parcerias e publicidade', outro: 'Outro assunto' };
export function readForm(data) {
  const get = (name, max) => String(data.get(name) ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
  const m = { subject: get('assunto', 20), name: get('nome', 120), email: get('email', 200), page: get('pagina', 300), text: get('mensagem', 5000) };
  if (get('site', 200)) return { spam: true };
  if (!SUBJECTS[m.subject]) return { error: 'Escolha um assunto.' };
  if (m.name.length < 2) return { error: 'Informe o seu nome.' };
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(m.email)) return { error: 'Informe um e-mail válido para receber a resposta.' };
  if (m.text.length < 20) return { error: 'Conte um pouco mais: a mensagem precisa de pelo menos 20 caracteres.' };
  if (data.get('aceite') !== 'sim') return { error: 'Confirme que leu a política de privacidade.' };
  return { message: m };
}
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

// Boîte aux lettres : un seul objet durable (SQLite, offre gratuite). Les messages sont effacés après douze mois.
export class Caixa {
  constructor(ctx) {
    this.ctx = ctx; this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS mensagens (id TEXT PRIMARY KEY, criada INTEGER, assunto TEXT, nome TEXT, email TEXT, pagina TEXT, texto TEXT, tratada INTEGER DEFAULT 0)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS limites (chave TEXT PRIMARY KEY, dia TEXT, total INTEGER)');
  }
  clean(now) {
    this.sql.exec('DELETE FROM mensagens WHERE criada < ?', now - 365 * 86_400_000);
    this.sql.exec('DELETE FROM limites WHERE dia < ?', new Date(now).toISOString().slice(0, 10));
  }
  async alarm() { this.clean(Date.now()); await this.ctx.storage.setAlarm(Date.now() + 86_400_000); }
  async fetch(request) {
    const url = new URL(request.url), now = Date.now(), today = new Date(now).toISOString().slice(0, 10);
    if (url.pathname === '/nova') {
      const { message: m, sender } = await request.json();
      this.clean(now);
      const count = this.sql.exec('SELECT total FROM limites WHERE chave = ?', sender).toArray()[0]?.total || 0;
      if (count >= 5) return new Response(null, { status: 429 });
      this.sql.exec('INSERT INTO limites VALUES (?, ?, 1) ON CONFLICT(chave) DO UPDATE SET total = total + 1', sender, today);
      const id = 'WJ-' + today.replace(/-/g, '').slice(2) + '-' + hex(crypto.getRandomValues(new Uint8Array(3))).toUpperCase();
      this.sql.exec('INSERT INTO mensagens (id, criada, assunto, nome, email, pagina, texto) VALUES (?, ?, ?, ?, ?, ?, ?)', id, now, m.subject, m.name, m.email, m.page, m.text);
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + 86_400_000);
      return new Response(id);
    }
    if (request.method === 'POST') {
      const { id, action } = await request.json();
      if (action === 'apagar') this.sql.exec('DELETE FROM mensagens WHERE id = ?', id);
      else this.sql.exec('UPDATE mensagens SET tratada = 1 - tratada WHERE id = ?', id);
      return new Response(null);
    }
    return Response.json(this.sql.exec('SELECT * FROM mensagens ORDER BY tratada, criada DESC LIMIT 200').toArray());
  }
}
const box = env => env.CAIXA.get(env.CAIXA.idFromName('contato'));

async function contact(request, env, url) {
  const back = '<a class="botao" href="/contato">Voltar ao formulário</a>';
  if (request.headers.get('origin') !== url.origin || Number(request.headers.get('content-length') || 0) > 40_000) return page(400, 'Envio recusado', '<p>Abra o formulário no próprio site e tente de novo.</p>', back);
  const form = readForm(await request.formData().catch(() => new FormData()));
  if (form.error) return page(400, 'Falta um detalhe', `<p>${esc(form.error)} Use o botão voltar do navegador para manter o que você escreveu.</p>`, back);
  // L'adresse IP n'est jamais conservée : seule une empreinte du jour sert à limiter les envois répétés.
  const day = new Date().toISOString().slice(0, 10), sender = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}|${env.CAIXA_TOKEN}|${request.headers.get('cf-connecting-ip')}`)));
  if (form.spam) return page(200, 'Mensagem recebida');
  const answer = await box(env).fetch('https://caixa/nova', { method: 'POST', body: JSON.stringify({ message: form.message, sender }) });
  if (answer.status === 429) return page(429, 'Muitos envios hoje', '<p>O limite é de cinco mensagens por dia. Tente de novo amanhã.</p>', back);
  if (!answer.ok) return page(503, 'Não foi possível enviar', '<p>Sua mensagem não foi registrada. Tente de novo em alguns minutos.</p>', back);
  return page(200, 'Mensagem recebida', `<p class="abre">Obrigado. O número do seu protocolo é <strong>${esc(await answer.text())}</strong>. Guarde este número: ele identifica o seu pedido.</p><p>A resposta será enviada ao e-mail informado.</p>`, '<a class="botao" href="/">Ir para a página inicial</a>');
}
// Page privée de lecture des messages, en français, protégée par une adresse secrète.
async function inbox(request, env, url) {
  if (request.method === 'POST') {
    if (request.headers.get('origin') !== url.origin) return page(400, 'Envio recusado');
    const data = await request.formData();
    await box(env).fetch('https://caixa/', { method: 'POST', body: JSON.stringify({ id: String(data.get('id')), action: String(data.get('acao')) }) });
    return new Response(null, { status: 303, headers: { location: url.pathname } });
  }
  const list = await (await box(env).fetch('https://caixa/')).json();
  const button = (id, action, text) => `<form method="post"><input type="hidden" name="id" value="${esc(id)}"><button class="botao" name="acao" value="${action}">${text}</button></form>`;
  const response = page(200, 'Messages reçus', list.length ? list.map(m => `<section class="recado"><h3>${esc(SUBJECTS[m.assunto] || m.assunto)} · ${esc(m.id)}${m.tratada ? ' · traité' : ''}</h3><p>${new Date(m.criada).toISOString().slice(0, 16).replace('T', ' ')} UTC · ${esc(m.nome)} · <a href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Webjornal ' + m.id)}">${esc(m.email)}</a>${m.pagina ? `<br>Page : ${esc(m.pagina)}` : ''}</p><p class="texto">${esc(m.texto)}</p>${button(m.id, 'tratar', m.tratada ? 'Remettre à traiter' : 'Marquer comme traité')}${button(m.id, 'apagar', 'Effacer')}</section>`).join('') : '<p>Aucun message pour le moment.</p>', 'Les messages sont effacés après douze mois.');
  response.headers.set('referrer-policy', 'same-origin');
  return response;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), post = request.method === 'POST';
    if (url.hostname === 'webjornal.com') { url.hostname = HOST; return Response.redirect(url.href, 301); }
    const live = url.hostname === HOST;
    if (env.CAIXA_TOKEN && url.pathname === '/caixa/' + env.CAIXA_TOKEN) return inbox(request, env, url);
    if (post && url.pathname === '/contato') return contact(request, env, url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
    if (!live && url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': TYPES.txt } });
    if (url.pathname === `/${INDEXNOW_KEY}.txt`) return new Response(INDEXNOW_KEY, { headers: { 'content-type': TYPES.txt } });
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) { url.pathname = url.pathname.replace(/\/+$/, '') || '/'; return Response.redirect(url.href, 301); }
    const missing = () => page(404, 'Página não encontrada', '<p>Ela pode ter mudado de endereço. A busca de empresas costuma resolver.</p>');
    const file = fileFor(url.pathname);
    if (!file) return missing();
    const media = file.startsWith('midia/'), backup = new Request('https://webjornal.com/__copia/' + file);
    let source = await fetch(SOURCE + file, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': media ? 86400 : 900, 404: 60, '500-599': 0 } } }).catch(() => null);
    if (source?.status === 404) return missing();
    if (source?.ok) {
      const copy = new Response(source.clone().body, { headers: { 'cache-control': 'public, max-age=604800' } });
      ctx.waitUntil(caches.default.put(backup, copy).catch(() => {}));
    } else source = await caches.default.match(backup);
    if (!source) return page(503, 'Página indisponível no momento');
    const headers = { 'content-type': TYPES[file.split('.').pop()], 'cache-control': `public, max-age=${media ? 604800 : 600}`, ...(live ? {} : { 'x-robots-tag': 'noindex' }), ...SECURITY };
    if (!file.endsWith('.mp4')) return new Response(source.body, { headers });
    headers['accept-ranges'] = 'bytes';
    const bytes = await source.arrayBuffer(), part = slice(bytes, request.headers.get('range'));
    return part ? new Response(part.body, { status: part.status, headers: { ...headers, ...part.headers } }) : new Response(bytes, { headers });
  },
};
