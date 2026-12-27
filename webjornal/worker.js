// Worker Cloudflare « webjornal » : sert les pages générées sur la branche « webjornal-site ».
// Offre gratuite : aucun calcul ici, seulement un relais avec cache et une copie de secours de 7 jours.
const SOURCE = 'https://raw.githubusercontent.com/actualitesfoff/actualites-fr/webjornal-site/';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', xml: 'application/xml; charset=utf-8', txt: 'text/plain; charset=utf-8' };
const SECURITY = {
  'content-security-policy': "default-src 'none'; style-src 'self'; script-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000',
};
export function fileFor(path) {
  if (path === '/') return 'index.html';
  if (path === '/sobre') return 'sobre.html';
  if (/^\/empresa\/[a-z0-9-]{1,120}$/.test(path)) return path.slice(1) + '.html';
  return ['/estilo.css', '/ranking.js', '/dados.json', '/robots.txt', '/sitemap.xml'].includes(path) ? path.slice(1) : null;
}
const page = (status, text) => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Webjornal</title><link rel="stylesheet" href="/estilo.css"><main class="band"><h1>${text}</h1><p><a href="/">Ir para a página inicial</a></p></main></html>`,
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
    const backup = new Request('https://webjornal.com/__copia/' + file);
    let source = await fetch(SOURCE + file, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 900, 404: 60, '500-599': 0 } } }).catch(() => null);
    if (source?.status === 404) return page(404, 'Página não encontrada');
    if (source?.ok) {
      const copy = new Response(source.clone().body, { headers: { 'cache-control': 'public, max-age=604800' } });
      ctx.waitUntil(caches.default.put(backup, copy).catch(() => {}));
    } else source = await caches.default.match(backup);
    if (!source) return page(503, 'Página indisponível no momento');
    return new Response(source.body, { headers: { 'content-type': TYPES[file.split('.').pop()], 'cache-control': 'public, max-age=600', ...(live ? {} : { 'x-robots-tag': 'noindex' }), ...SECURITY } });
  },
};
