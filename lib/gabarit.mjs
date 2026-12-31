// Gabarit commun des pages générées : en-tête, navigation, pied de page. Le pied de page est aussi injecté dans la
// home par scripts/build.mjs, pour qu'un seul texte fasse foi partout.
import { esc } from './render.mjs';

export const EDITEUR = 'DeepSci Labs LLC';
export const CONTACT = 'contact@actualites.fr';
export const ALERTES_ATOM = 'https://raw.githubusercontent.com/actualitesfoff/actualites-fr/donnees/public/alertes.xml';

const NAV = [
  ['#wallstreet', 'Wall Street'],
  ['#paris', 'Paris'],
  ['elus/', 'Élus américains'],
  ['milliardaires/', 'Milliardaires'],
  ['actualites/', 'Actualités'],
  ['lettre/', 'Lettre du matin'],
  ['societes/', 'Sociétés'],
  ['dirigeants/', 'Déclarants'],
  ['intelligence/', 'Intelligence Pro'],
  ['analyses/', 'Analyses'],
  ['barometre-declarations/', 'Études'],
  ['recherche/', 'Rechercher'],
];

export function navLinks(root) {
  return NAV.map(([href, label]) => `<a href="${root}${href}">${esc(label)}</a>`).join('');
}

const col = (title, links) => `<div class="pied-col"><h2>${esc(title)}</h2><ul>${links
  .map(([href, label, attrs = '']) => `<li><a href="${esc(href)}"${attrs}>${esc(label)}</a></li>`).join('')}</ul></div>`;

// Pied de page : rubriques, données et méthode, informations légales, avertissements. `root` : chemin relatif
// vers la racine du site ('' pour la home, '../' ou '../../' pour les pages).
export function footer(root = '') {
  return `<footer class="pied">
<div class="wrap">
<div class="pied-grille">
<div class="pied-marque">
<a class="logo" href="${root || './'}">Actualites<span>.fr</span></a>
<p>Actualités financières : qui achète, qui vend. Chaque jour, les achats et ventes d’actions déclarés par les dirigeants, les élus américains et les grandes fortunes, reliés au document officiel qui fait foi.</p>
<p><a class="pied-cta" href="${root}contact/">Nous écrire</a></p>
</div>
${col('Rubriques', [
    [root + '#wallstreet', 'Wall Street'], [root + '#paris', 'Bourse de Paris'], [root + 'intentions-de-vente/', 'Intentions de vente'], [root + 'elus/', 'Élus américains'],
    [root + 'milliardaires/', 'Milliardaires'], [root + 'lettre/', 'Lettre du matin'], [root + 'societes/', 'Sociétés'],
    [root + 'dirigeants/', 'Dirigeants'], [root + 'mes-societes/', 'Mes sociétés'], [root + 'radar/', 'Radar'],
  ])}
${col('Données et méthode', [
    [root + 'analyses/', 'Analyses et guides'], [root + 'barometre-hebdomadaire/', 'Baromètre hebdomadaire'], [root + 'barometre-declarations/', 'Baromètre mensuel et trimestriel'], [root + 'operations-exceptionnelles.xml', 'Flux des opérations exceptionnelles (Atom)'], [root + 'analyses.xml', 'Flux des analyses (Atom)'], [root + 'methode/', 'Méthode de lecture'], [root + 'sources/', 'Sources et licences'], [root + 'corrections/', 'Corrections'],
    [ALERTES_ATOM, 'Flux des alertes (Atom)', ' rel="nofollow"'], [root + 'radar/', 'État de la collecte'],
  ])}
${col('Le site', [
    [root + 'a-propos/', 'À propos'], [root + 'intelligence/', 'Intelligence Pro'], [root + 'mentions-legales/', 'Mentions légales'],
    [root + 'cgu/', 'Conditions d’utilisation'], [root + 'confidentialite/', 'Confidentialité'], [root + 'contact/', 'Contact'],
  ])}
</div>
<div class="pied-bas">
<p>Informations tirées de déclarations réglementaires publiques (SEC, AMF, Congrès des États-Unis), reprises telles que déclarées, chacune reliée à son document. Elles ne constituent ni un conseil en investissement ni une recommandation. Aucun cours de bourse n’est affiché. Heures exprimées à Paris, sauf mention contraire.</p>
<p>Fortunes : estimations de Forbes (World’s Billionaires 2026, données au 1er mars 2026). Données des élus américains reprises pour l’information du public uniquement (5 U.S.C. § 13107(c)).</p>
<p>© 2026 ${EDITEUR}, éditeur d’Actualites.fr. Sans accord, aucun cookie de mesure Google n’est déposé ; la mesure Cloudflare reste agrégée (<a href="${root}confidentialite/">confidentialité</a>).</p>
</div>
</div>
</footer>`;
}

// En-tête commun : aussi posé par _worker.js sur les pages de l'ancien site relues sous actualites.fr.
export function entete(root, kicker = 'Actualités financières : qui achète, qui vend') {
  return `<header class="pg-head"><div class="wrap">
  <a class="logo" href="${root || './'}">Actualites<span>.fr</span></a>
  <span class="tag">${esc(kicker)}</span>
  <nav aria-label="Rubriques">${navLinks(root)}</nav>
</div></header>`;
}

// En-tête des pages d'entonnoir (mes-societes/, guide/) : le menu est replié, la page garde une seule suite.
function enteteSimple(root) {
  return `<header class="pg-head pg-simple"><div class="wrap">
  <a class="logo" href="${root || './'}">Actualites<span>.fr</span></a>
  <details class="menu"><summary>Menu</summary><nav aria-label="Rubriques">${navLinks(root)}</nav></details>
</div></header>`;
}

export function layout({ root, title, description, canonicalPath, noindex = false, body, simple = false, kicker = 'Actualités financières : qui achète, qui vend' }) {
  const url = canonicalPath ? new URL(canonicalPath, 'https://actualites.fr/').href : null;
  if (url && !url.startsWith('https://actualites.fr/')) throw new Error('URL canonique externe');
  const jsonLd = url ? JSON.stringify({
    '@context': 'https://schema.org', '@type': 'WebPage', '@id': url + '#webpage', url,
    name: title, description, inLanguage: 'fr',
    publisher: {'@type': 'Organization', name: 'Actualites.fr', url: 'https://actualites.fr/'}
  }).replace(/</g, '\\u003c') : null;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<link rel="icon" href="/favicon.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta charset="utf-8">
<link rel="alternate" type="application/atom+xml" title="Actualités Actualites.fr" href="/actualites.xml">
<link rel="alternate" type="application/atom+xml" title="Analyses Actualites.fr" href="/analyses.xml">
<link rel="alternate" type="application/atom+xml" title="Opérations exceptionnelles Actualites.fr" href="/operations-exceptionnelles.xml">
<script defer src="/assets/consentement.js"></script>
${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
${noindex ? '<meta name="robots" content="noindex, follow">' : ''}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${url ? `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">\n<meta property="og:title" content="${esc(title)}">\n` : ''}<link rel="stylesheet" href="${root}assets/pages.css">
</head>
<body>
${simple ? enteteSimple(root) : entete(root, kicker)}
<main class="wrap">
${body}
</main>
${footer(root)}
</body>
</html>
`;
}


