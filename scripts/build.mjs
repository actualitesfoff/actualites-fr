// Construit le site statique dans dist/ : la home, le Radar, les deux modules de rendu partagés avec la
// collecte (lib/render.mjs, lib/signals.mjs), les pages institutionnelles, les pages Élus et Milliardaires et, si
// l'on fournit les données de la branche « donnees » (--data <dossier>), les pages sociétés, dirigeants et la
// lettre du matin remplies. Sans données, les pages sont produites avec des états vides explicites.
import { cpSync, mkdirSync, rmSync, writeFileSync, copyFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from '../lib/site.mjs';
import { accueilStatique } from '../lib/accueil-statique.mjs';
import { scanDocumentIds } from '../lib/liens-scan.mjs';
import { entete, footer } from '../lib/gabarit.mjs';
import { loadForbes } from '../lib/milliardaires.mjs';
import { loadBillionaires } from '../lib/pipeline.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const OUT = path.resolve(opt('--out') || path.join(ROOT, 'dist'));
const DATA = opt('--data') || process.env.DATA_DIR;
const json = file => JSON.parse(readFileSync(file, 'utf8'));

rmSync(OUT, { recursive: true, force: true });
cpSync(path.join(ROOT, 'site'), OUT, { recursive: true });
mkdirSync(path.join(OUT, 'radar/lib'), { recursive: true });
for (const file of ['render.mjs', 'signals.mjs']) copyFileSync(path.join(ROOT, 'lib', file), path.join(OUT, 'radar/lib', file));
// Horloge des marchés partagée avec la home (site/assets/salle.mjs l'importe depuis assets/).
copyFileSync(path.join(ROOT, 'lib/marches.mjs'), path.join(OUT, 'assets/marches.mjs'));
writeFileSync(path.join(OUT, '.nojekyll'), '');
// En-têtes servis par Cloudflare Pages : le site est indexé sur actualites.fr, jamais sur l'adresse *.pages.dev.
writeFileSync(path.join(OUT, '_headers'), 'https://:project.pages.dev/*\n  X-Robots-Tag: noindex, nofollow\n\n/croisements/*\n  X-Robots-Tag: noindex\n\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');

// En-tête et pied de page posés par _worker.js sur les pages de l'ancien site (liens absolus, toutes profondeurs).
const worker = path.join(OUT, '_worker.js');
const source = readFileSync(worker, 'utf8');
const portraits = Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('../config/portraits.json', import.meta.url), 'utf8'))).filter(([k]) => !k.startsWith('_')));
const ligne = "export const GABARIT = { entete: '', pied: '', bandeau: '', avis: '', portraits: {} };";
if (!source.includes(ligne)) throw new Error('_worker.js : gabarit introuvable');
// Bandeau de date des fortunes (les fiches affichent le classement Forbes 2026) et adresse du relais des avis.
const bandeau = '<div class="fiche-date"><div class="wrap">Fortunes : estimations Forbes (World’s Billionaires 2026) arrêtées au 1er mars 2026, en dollars. Elles ne suivent pas les cours au jour le jour : une fortune adossée à des actions cotées peut avoir varié depuis.</div></div>';
const avis = process.env.CONTACT_ENDPOINT ? process.env.CONTACT_ENDPOINT.replace(/\/contact$/, '/avis') : '';
writeFileSync(worker, source.replace(ligne, `export const GABARIT = ${JSON.stringify({ entete: entete('/'), pied: footer('/'), bandeau, avis, portraits })};`));

// Pied de page commun injecté dans la home : un seul texte fait foi.
const home = path.join(OUT, 'index.html');
const html = readFileSync(home, 'utf8');
if (!/<footer[\s\S]*?<\/footer>/.test(html)) throw new Error('pied de page de la home introuvable');
writeFileSync(home, html.replace('</nav>', '<a href="actualites/">Actualités</a><a href="societes/">Sociétés</a><a href="dirigeants/">Déclarants</a><a href="analyses/">Analyses</a><a href="barometre-declarations/">Études</a></nav>').replace(/<footer[\s\S]*?<\/footer>/, footer('')));

let state = {};
let status = null;
let letters = [];
let releve = {};
let nowIso = new Date().toISOString();
if (DATA) {
  const stateFile = path.join(DATA, 'state/records.json');
  if (!existsSync(stateFile)) {
    console.log(`Pas d'état de collecte dans ${DATA} : pages produites sans données.`);
  } else {
    state = json(stateFile);
    const lettersDir = path.join(DATA, 'public/lettres');
    letters = existsSync(lettersDir)
      ? readdirSync(lettersDir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map(f => json(path.join(lettersDir, f)))
      : [];
    const statusFile = path.join(DATA, 'public/status.json');
    status = existsSync(statusFile) ? json(statusFile) : null;
    nowIso = status?.lastAttempt || nowIso;
    for (const nom of ['dirigeants', 'journal']) {
      const f = path.join(DATA, `public/${nom}.json`);
      if (existsSync(f)) releve[nom] = json(f);
    }
  }
}
const { files, stats, discoveryHtml, retentionHtml } = buildSite({
  popularity: json(path.join(ROOT, 'config/retention-popularite.json')),
  state, letters, nowIso, newsNowIso: new Date().toISOString(), status, scanIds: scanDocumentIds(releve),
  // Adresse du Worker du formulaire de contact (variable du dépôt CONTACT_ENDPOINT, voir .github/workflows/contact.yml).
  contactEndpoint: process.env.CONTACT_ENDPOINT || null,
  portfolio: json(path.join(ROOT, 'config/portfolio.json')),
  billionaires: await loadBillionaires(path.join(ROOT, 'data/forbes2026-top200.psv')),
  forbes: loadForbes(readFileSync(path.join(ROOT, 'data/forbes2026-top200.psv'), 'utf8'), readFileSync(path.join(ROOT, 'data/milliardaires-groupes.psv'), 'utf8')),
  linksConfig: json(path.join(ROOT, 'config/milliardaires.json')),
  publicites: json(path.join(ROOT, 'config/publicites.json')),
  calendarConfig: json(path.join(ROOT, 'config/calendrier-financier.json')),
  sources: json(path.join(ROOT, 'config/sources.json')),
});
const anchor = '<section id="preuve">';
let renderedHome = readFileSync(home, 'utf8');
// Avec des données, l'accueil part déjà rempli avec le dernier relevé (le navigateur le rafraîchit ensuite).
if (releve.dirigeants || releve.journal) {
  // La note sur les exemples de la maquette n'a plus d'objet une fois ces blocs remplis.
  renderedHome = accueilStatique(renderedHome.replace(/<!-- Maquette v3[\s\S]*?-->\n/, ''), { ...releve, elus: JSON.parse(files['elus/index.json']), milliardaires: JSON.parse(files['milliardaires/index.json']), pages: JSON.parse(files['societes/index.json']) });
}
if (!renderedHome.includes(anchor)) throw new Error('Emplacement des dossiers absent');
writeFileSync(home, renderedHome.replace('<section id="scan"', () => retentionHtml + '<section id="scan"').replace(anchor, () => discoveryHtml + anchor)
  .replace('</head>', '<link rel="alternate" type="application/atom+xml" title="Actualités Actualites.fr" href="/actualites.xml">\n<link rel="alternate" type="application/atom+xml" title="Analyses Actualites.fr" href="/analyses.xml">\n</head>'));
for (const [rel, content] of Object.entries(files)) {
  const file = path.join(OUT, rel);
  if (!file.startsWith(OUT + path.sep)) throw new Error('chemin refusé : ' + rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}
console.log(`Pages générées : ${stats.societes} sociétés, ${stats.dirigeants} déclarants, ${stats.lettres} lettres, ${stats.elus} opérations d’élus, ${stats.milliardaires} déclarations de milliardaires (données du ${nowIso}).`);
console.log(`Intentions de vente : ${stats.intentions.avis} avis 144 sur 30 jours, ${stats.intentions.executes} suivis d’une cession déclarée.`);
console.log(`Registres croisés : ${stats.croisements.fortunes} fiches milliardaires enrichies.`);
console.log('Maillage : '+stats.maillage.atteignables+'/'+stats.maillage.indexables+' fiches indexables atteignables depuis les annuaires ; '+stats.maillage.orphelines.length+' orphelines.');
console.log('Site construit dans ' + path.relative(ROOT, OUT) + '/');



