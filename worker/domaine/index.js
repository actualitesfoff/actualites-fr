// actualites.fr : Worker « actualites-domaine » du compte Cloudflare historique (celui où la zone actualites.fr est
// active). Décision du porteur du projet (13 déc. 2026) : le domaine reste sur ce compte et relaie le nouveau site,
// publié sur Cloudflare Pages (projet actualites-fr, compte du site). Les fiches milliardaires sont relues par le
// _worker.js du nouveau site, habillées à son style. Version précédente : relais vers actualites-milliardaires.pages.dev
// (copie dans precedent.js). Aucun stockage ici : les avis des fiches partent vers le nouveau site, qui les transmet
// au Worker du formulaire.
const ORIGIN = 'https://actualites-fr.pages.dev';
const HOST = 'actualites.fr';
const AVIS = '/api/feedback/';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if ((url.hostname !== HOST || url.protocol !== 'https:') && (url.hostname === HOST || url.hostname.endsWith('.' + HOST))) {
      return Response.redirect('https://' + HOST + url.pathname + url.search, 301);
    }
    const post = request.method === 'POST' && url.pathname === AVIS;
    if (!post && request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Methode non autorisee', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const headers = {
      Accept: request.headers.get('Accept') || '*/*',
      'Accept-Language': request.headers.get('Accept-Language') || 'fr',
    };
    if (post) {
      headers['Content-Type'] = request.headers.get('Content-Type') || 'application/x-www-form-urlencoded';
      headers.Origin = request.headers.get('Origin') || 'https://' + HOST;
    }
    const res = await fetch(ORIGIN + url.pathname + url.search, {
      method: request.method, headers, body: post ? await request.text() : undefined, redirect: 'manual',
    });
    const h = new Headers(res.headers);
    const loc = h.get('Location');
    if (loc) h.set('Location', loc.split(ORIGIN).join('https://' + HOST));
    h.delete('X-Robots-Tag'); // posé sur *.pages.dev seulement : actualites.fr doit rester indexable
    h.set('X-Content-Type-Options', 'nosniff');
    return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers: h });
  },
};
