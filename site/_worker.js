// Bascule du domaine (13 déc. 2026) : actualites.fr sert le nouveau site. Les pages de l'ancien site absentes ici
// (fiches milliardaires, études, observatoire, etc., dépôt verityWt/actualites-milliards) restent servies sous la même
// adresse : elles sont relues sur l'ancien déploiement, sans redirection ni copie. Appelé seulement pour les chemins de
// _routes.json ; tout le reste est servi en statique par Cloudflare Pages, sans coût de requête.
export const ANCIEN = 'https://actualites-milliardaires.pages.dev';
// Chemins publiés ici sous un autre nom que sur l'ancien site.
export const CORRESPONDANCES = { '/sitemap-milliardaires.xml': '/sitemap.xml' };
// En-tête et pied de page du nouveau site, injectés au build (scripts/build.mjs) ; vides ici, la page reste intacte.
export const GABARIT = { entete: '', pied: '', bandeau: '', avis: '', portraits: {} };

// Habille une page de l'ancien site aux couleurs du nouveau : même en-tête, même pied de page, feuille de style
// d'harmonisation chargée après l'ancienne (qui garde la mise en page des fiches). Si un repère manque, rien n'est
// remplacé à cet endroit.
export function habiller(html, gabarit = GABARIT, chemin = '', registres = '') {
  if (!gabarit.entete) return html;
  html = inserer(html, registres);
  const fiche = /^\/milliardaires\/([a-z0-9-]+)\/$/.exec(chemin)?.[1];
  const p = fiche && gabarit.portraits?.[fiche];
  return (p ? portrait(html, p) : html)
    .replace(/<\/head>/i, '<link rel="stylesheet" href="/assets/fiches.css">\n' + (!/googletagmanager\.com|consentement\.js/i.test(html) ? '<script defer src="/assets/consentement.js"></script>\n' : '') + '</head>')
    .replace(/<header class="top">[\s\S]*?<\/header>/, gabarit.entete + (gabarit.bandeau || ''))
    .replace(/<footer class="band">[\s\S]*?<\/footer>/, gabarit.pied);
}

// Place les registres croisés de la fortune (croisements/<fiche>.txt, produits au build) avant la revue de presse, et
// leur entrée dans le sommaire. Repère absent : la fiche reste intacte.
export function inserer(html, registres) {
  const repere = '<section class="bio-section" id="actualite">';
  if (!registres || !html.includes(repere)) return html;
  return html.replace(repere, () => registres + repere)
    .replace('<a href="#parcours">', () => '<a href="#registres">Déclarations</a><a href="#parcours">');
}

// Fragment de la fiche demandée, ou vide (fortune sans donnée, page d'une autre rubrique, panne).
export async function fragmentRegistres(url, env) {
  const fiche = /^\/milliardaires\/([a-z0-9-]+)\/$/.exec(url.pathname)?.[1];
  if (!fiche) return '';
  try {
    const r = await env.ASSETS.fetch(new Request(url.origin + '/croisements/' + fiche + '.txt'));
    const t = r.status === 200 ? await r.text() : '';
    return t.startsWith('<section class="bio-section croisement"') ? t : '';
  } catch {
    return '';
  }
}

// Remplace la photo principale d'une fiche (la seule chargée en priorité) par celle de config/portraits.json.
export function portrait(html, p) {
  const attr = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return html.replace(/<img\b[^>]*\bfetchpriority="high"[^>]*>/, tag => tag
    .replace(/\bsrc="[^"]*"/, `src="${attr(p.src)}"`)
    .replace(/\bdata-portrait-fallbacks="[^"]*"/, 'data-portrait-fallbacks="[]"')
    .replace(/\bwidth="\d+"/, `width="${Number(p.largeur)}"`)
    .replace(/\bheight="\d+"/, `height="${Number(p.hauteur)}"`)
    .replace(/^<img\b/, `<img title="${attr(p.credit)}"`));
}

export async function relire(url, request, chemin = url.pathname, recuperer = fetch, gabarit = GABARIT, registres = '') {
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
  if (request.method !== 'HEAD' && r.status === 200 && /text\/html/i.test(h.get('content-type') || '') && gabarit.entete) {
    h.delete('content-length');
    h.delete('etag');
    // Le bloc des registres change à chaque collecte horaire : l'ancien site autorisait 24 h de cache partagé.
    if (registres) h.set('cache-control', 'public, max-age=60, s-maxage=3600');
    return new Response(habiller(await r.text(), gabarit, chemin, registres), { status: 200, headers: h });
  }
  return new Response(request.method === 'HEAD' ? null : r.body, { status: r.status, statusText: r.statusText, headers: h });
}

export async function relayerAvis(request, gabarit = GABARIT, recuperer = fetch) {
  if (!gabarit.avis) return new Response('Avis indisponible', { status: 503 });
  try {
    const r = await recuperer(gabarit.avis, {
      method: 'POST', body: await request.text(),
      headers: { 'content-type': request.headers.get('content-type') || 'application/x-www-form-urlencoded', origin: request.headers.get('origin') || new URL(request.url).origin },
    });
    return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json' } });
  } catch {
    return new Response('Avis indisponible', { status: 502 });
  }
}

export default {
  async fetch(request, env, _ctx, recuperer = fetch, gabarit = GABARIT) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD' && !(request.method === 'POST' && url.pathname === '/api/feedback/')) {
      return new Response('Méthode non permise', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    // Avis « Cette fiche vous a-t-elle été utile ? » des fiches de l'ancien site : relayés au Worker du formulaire.
    if (request.method === 'POST') return relayerAvis(request, gabarit, recuperer);
    const autre = CORRESPONDANCES[url.pathname];
    if (autre) return (await relire(url, request, autre, recuperer, gabarit)) || new Response('Indisponible', { status: 502 });
    // Le nouveau site d'abord ; l'ancien seulement pour ce qui n'existe pas ici.
    const local = await env.ASSETS.fetch(request);
    if (local.status !== 404) return local;
    const registres = request.method === 'GET' ? await fragmentRegistres(url, env) : '';
    const ancien = await relire(url, request, url.pathname, recuperer, gabarit, registres);
    return ancien && ancien.status !== 404 ? ancien : local;
  },
};
