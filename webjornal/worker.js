// Worker Cloudflare « webjornal » : sert les pages générées sur la branche « webjornal-site ».
// Offre gratuite : aucun calcul ici, seulement un relais avec cache et une copie de secours de 7 jours.
const SOURCE = 'https://raw.githubusercontent.com/actualitesfoff/actualites-fr/webjornal-site/';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', xml: 'application/xml; charset=utf-8', txt: 'text/plain; charset=utf-8',
  webp: 'image/webp', jpg: 'image/jpeg', mp4: 'video/mp4', woff2: 'font/woff2' };
const SECURITY = {
  'content-security-policy': "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; media-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000',
};
export function fileFor(path) {
  if (path === '/') return 'index.html';
  if (/^\/(sobre|empresas|setores|meses|pessoas|guias)$/.test(path)) return path.slice(1) + '.html';
  if (/^\/(empresa|setor|pessoa|guia|grupo)\/[a-z0-9-]{1,120}$/.test(path) || /^\/mes\/\d{4}-\d{2}$/.test(path) || /^\/ano\/\d{4}$/.test(path)) return path.slice(1) + '.html';
  if (/^\/midia\/[a-z-]{1,40}\.(webp|jpg|mp4|woff2)$/.test(path)) return path.slice(1);
  return ['/estilo.css', '/webjornal.js', '/dados.json', '/robots.txt', '/sitemap.xml'].includes(path) ? path.slice(1) : null;
}
// Safari ne lit une vidéo que si le serveur accepte les lectures partielles.
export function slice(bytes, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || ''), size = bytes.byteLength;
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end) return { status: 416, body: null, headers: { 'content-range': `bytes */${size}` } };
  return { status: 206, body: bytes.slice(start, end + 1), headers: { 'content-range': `bytes ${start}-${end}/${size}` } };
}
const page = (status, text) => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Webjornal</title><link rel="stylesheet" href="/estilo.css"><header class="topo"><a class="logo" href="/">webjornal</a></header><main class="faixa"><div class="in"><h1>${text}</h1><p><a class="botao" href="/empresas">Procurar uma empresa</a></p></div></main></html>`,
  { status, headers: { 'content-type': TYPES.html, 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...SECURITY } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
    if (url.hostname === 'www.webjornal.com') { url.hostname = 'webjornal.com'; return Response.redirect(url.href, 301); }
    const live = url.hostname === 'webjornal.com';
    if (!live && url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': TYPES.txt } });
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) { url.pathname = url.pathname.slice(0, -1); return Response.redirect(url.href, 301); }
    const file = fileFor(url.pathname);
    if (!file) return page(404, 'Página não encontrada');
    const media = file.startsWith('midia/'), backup = new Request('https://webjornal.com/__copia/' + file);
    let source = await fetch(SOURCE + file, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': media ? 86400 : 900, 404: 60, '500-599': 0 } } }).catch(() => null);
    if (source?.status === 404) return page(404, 'Página não encontrada');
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
