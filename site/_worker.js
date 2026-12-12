// Bascule du domaine (13 déc. 2026) : actualites.fr sert le nouveau site. Les pages de l'ancien site absentes ici
// (fiches milliardaires, études, observatoire, etc., dépôt verityWt/actualites-milliards) restent servies sous la même
// adresse : elles sont relues sur l'ancien déploiement, sans redirection ni copie. Appelé seulement pour les chemins de
// _routes.json ; tout le reste est servi en statique par Cloudflare Pages, sans coût de requête.
export const ANCIEN = 'https://actualites-milliardaires.pages.dev';
// Chemins publiés ici sous un autre nom que sur l'ancien site.
export const CORRESPONDANCES = { '/sitemap-milliardaires.xml': '/sitemap.xml' };

export async function relire(url, request, chemin = url.pathname, recuperer = fetch) {
  let r;
  try {
    r = await recuperer(ANCIEN + chemin + url.search, {
      method: request.method,
      headers: { accept: request.headers.get('accept') || '*/*', 'accept-language': request.headers.get('accept-language') || 'fr' },
      redirect: 'manual',
    });
  } catch {
    return null;
  }
  const h = new Headers(r.headers);
  const loc = h.get('location');
  if (loc && loc.startsWith(ANCIEN)) h.set('location', url.origin + loc.slice(ANCIEN.length));
  h.delete('set-cookie');
  return new Response(request.method === 'HEAD' ? null : r.body, { status: r.status, statusText: r.statusText, headers: h });
}

export default {
  async fetch(request, env, _ctx, recuperer = fetch) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Méthode non permise', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const url = new URL(request.url);
    const autre = CORRESPONDANCES[url.pathname];
    if (autre) return (await relire(url, request, autre, recuperer)) || new Response('Indisponible', { status: 502 });
    // Le nouveau site d'abord ; l'ancien seulement pour ce qui n'existe pas ici.
    const local = await env.ASSETS.fetch(request);
    if (local.status !== 404) return local;
    const ancien = await relire(url, request, url.pathname, recuperer);
    return ancien && ancien.status !== 404 ? ancien : local;
  },
};
