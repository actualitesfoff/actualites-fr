// Assemblage du site statique : pages sociétés, dirigeants et lettre (pages.mjs), élus américains (elus.mjs),
// milliardaires (milliardaires.mjs), pages institutionnelles (institution.mjs), et les fichiers JSON compacts
// lus par la home. Sans état de collecte, les pages sont produites vides (états vides explicites), jamais inventées.
import { convergencePages, linkConvergenceStudies } from './etudes-convergences.mjs';
import { regulatoryPages, linkRegulatoryStudies } from './etudes-reglementaires.mjs';
import { addDirectoryLinks, auditDirectoryLinks } from './maillage.mjs';
import { weeklyPage } from './hebdo.mjs';
import { addRegisters } from './registres.mjs';
import { addIntentions } from './form144.mjs';
import { discovery } from './accueil-decouverte.mjs';
import { geoPages } from './geo.mjs';
import { addEntityHistories } from './historiques.mjs';
import { addFortuneRelations } from './relations-fortunes.mjs';
import { addCroisements } from './croisements.mjs';
import { addFinancialCalendar } from './calendrier-financier.mjs';
import { enrichSeo, seoGate, studiesPages } from './seo-cycle.mjs';
import { analysesPages, analysesFeed, linkAnalyses } from './analyses.mjs';
import { studyPage } from './etude-declarations.mjs';
import { buildPages, correctedLetter } from './pages.mjs';
import { newsSitemap, newsArchive, newsFeed } from './google-news.mjs';
import { elusData, elusHome, elusPage } from './elus.mjs';
import { loadLinks, milliardairesData, milliardairesHome, milliardairesPage } from './milliardaires.mjs';
import { institutionPages } from './institution.mjs';
import { contactPage } from './contact.mjs';
import { intelligencePage } from './intelligence.mjs';
import { exemples, recherchePage } from './recherche.mjs';
import { suiviDonnees, suiviPage } from './suivi.mjs';
import { guidesPages } from './guides.mjs';
import { layout } from './gabarit.mjs';
import { esc } from './render.mjs';
import { addEmergingFortunes } from './fortunes-emergentes.mjs';
import { retentionData, retentionHome } from './retention.mjs';
import { buildScanDocuments } from './liens-scan.mjs';

export const DOMAINE = 'https://actualites.fr/';

// Page 404 (liens absolus : servie à toutes les profondeurs). Sa présence désactive aussi le repli « application
// monopage » de Cloudflare Pages, pour que _worker.js sache qu'une page manque et la cherche sur l'ancien site.
export function page404() {
  return layout({ root: '/', title: 'Page introuvable · Actualites.fr', description: 'Cette page n’existe pas ou a changé d’adresse.', noindex: true, body: `
<h1>Page introuvable</h1>
<p class="lead">Cette page n’existe pas ou a changé d’adresse. Cherchez directement la société ou le dirigeant qui vous intéresse.</p>
<p><a class="bouton" href="/recherche/">Rechercher une société ou un dirigeant</a></p>
<p>Ou repartez de la <a href="/">une</a>, de la <a href="/lettre/">lettre du matin</a>, des <a href="/milliardaires/">milliardaires</a> ou de l’<a href="/societes/">annuaire des sociétés</a>.</p>` });
}

// Plan du site : nos pages (sitemap-site.xml) et celles de l'ancien site relues par _worker.js (sitemap-milliardaires.xml).
export function sitemaps(chemins, nowIso) {
  const urls = ['', 'radar/', ...chemins.filter(c => c.endsWith('index.html') && c !== '404.html').map(c => c.slice(0, -'index.html'.length))];
  const site = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(urls)].sort()
    .map(u => `<url><loc>${DOMAINE}${u.split('/').map(encodeURIComponent).join('/')}</loc></url>`).join('\n')}\n</urlset>\n`;
  const index = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<sitemap><loc>${DOMAINE}sitemap-site.xml</loc></sitemap>\n<sitemap><loc>${DOMAINE}sitemap-milliardaires.xml</loc></sitemap>\n<sitemap><loc>${DOMAINE}sitemap-news.xml</loc></sitemap>\n</sitemapindex>\n`;
  return { 'sitemap.xml': index, 'sitemap-site.xml': site };
}

export function buildSite({ state = {}, letters = [], portfolio, billionaires = {}, forbes = [], linksConfig = {}, calendarConfig = {}, sources = {}, status = null, contactEndpoint = null, publicites = {}, nowIso, newsNowIso = nowIso, scanIds = new Set(), popularity = null }) {
  letters = letters.map(correctedLetter);
  const { files, dir, stats } = buildPages({ rows: Object.values(state.insiders || {}), letters, portfolio, billionaires, nowIso, linksConfig, forbes });
  const pageIndex = JSON.parse(files['societes/index.json']);
  pageIndex.scanDocuments = buildScanDocuments(dir, scanIds);
  files['societes/index.json'] = JSON.stringify(pageIndex);
  const tickers = new Map();
  for (const c of dir.companies.values()) if (c.country === 'US' && c.ids.ticker && !tickers.has(c.ids.ticker)) tickers.set(c.ids.ticker, c.slug);

  const elus = elusData(Object.values(state.congres || {}), state.congresDocs || {}, { nowIso });
  files['elus/index.html'] = elusPage(elus, { tickers });
  files['elus/index.json'] = JSON.stringify(elusHome(elus));

  const links = loadLinks(linksConfig);
  const rows = [...dir.companies.values()].flatMap(c => c.rows);
  const md = milliardairesData(rows, { forbes, links, portfolio, dir, nowIso });
  files['milliardaires/index.html'] = milliardairesPage(md, { dir, links });
  files['milliardaires/index.json'] = JSON.stringify(milliardairesHome(md, { dir }));

  Object.assign(files, institutionPages({ sources: (sources.sources || []).filter(s => s.status !== 'disabled'), checkedOn: sources.checkedOn }));
  files['contact/index.html'] = contactPage({ endpoint: contactEndpoint });
  files['recherche/index.html'] = recherchePage({ societes: dir.companies.size, declarants: dir.people.size, exemples: exemples(dir) });

  const suivi = suiviDonnees(dir, nowIso);
  files['mes-societes/index.html'] = suiviPage(suivi);
  files['mes-societes/donnees.json'] = JSON.stringify(suivi);
  Object.assign(files, guidesPages({ letters, dir, publicites }));

  // Couverture réelle au moment du build (état de collecte), pour la page Intelligence Pro.
  const nowMs = Date.parse(nowIso);
  const recent = docs => Object.values(docs || {}).filter(d => d.status === 'ok' && nowMs - Date.parse(d.at || '') <= 30 * 86_400_000).length;
  const couverture = state.insiders ? {
    releve: status?.lastAttempt || nowIso, societes: dir.companies.size, declarants: dir.people.size,
    documentsSec: recent(state.insiderDocs), documentsAmf: recent(state.amfDocs), rapportsElus: elus.rapportsLus, fortunes: md.suivis.size,
  } : { releve: null, fortunes: md.suivis.size };
  files['intelligence/index.html'] = intelligencePage({ couverture, status });
  const study = studyPage(dir, nowIso);
  if (study) {
    files['observatoire-declarations/index.html'] = study;
    for (const k of ['societes/index.html', 'dirigeants/index.html']) {
      files[k] = files[k].replace('</main>', '<p><a href="/observatoire-declarations/">Observatoire des déclarations : bilan de la collecte par marché</a></p></main>');
    }
  }
  Object.assign(files, analysesPages());
  files['analyses.xml'] = analysesFeed();
  Object.assign(files, studiesPages(dir, nowIso));
  for (const k of ['analyses/index.html', 'societes/index.html', 'dirigeants/index.html']) files[k] = files[k].replace('</main>', '<p><a href="/barometre-declarations/">Baromètre mensuel des déclarations</a></p></main>');
  files["barometre-hebdomadaire/index.html"] = weeklyPage(dir, nowIso);
  for (const k of ["barometre-declarations/index.html", "analyses/index.html", "societes/index.html", "dirigeants/index.html"]) files[k] = files[k].replace("</main>", '<p><a href="/barometre-hebdomadaire/">Baromètre hebdomadaire SEC et AMF</a></p></main>');
  Object.assign(files, regulatoryPages(dir, nowIso));
  linkRegulatoryStudies(files);
  Object.assign(files, convergencePages(dir, nowIso));
  linkConvergenceStudies(files);
  linkAnalyses(files);
  geoPages(files, dir, elus, nowIso);
  addDirectoryLinks(files, dir);
  addEntityHistories(files, dir, nowIso);
  addFortuneRelations(files, dir, forbes, linksConfig);
  addFinancialCalendar(files, dir, calendarConfig, nowIso);
  addRegisters(files, dir, state, nowIso);
  const intentions = addIntentions(files, dir, state, nowIso);
  const croisements = addCroisements(files, { md, dir, links, state, nowIso });
  addEmergingFortunes(files);
  const articles = newsArchive(letters, files, newsNowIso);
  files['actualites/index.html'] = layout({root:'../',canonicalPath:'actualites/',title:'Actualités financières : dernières publications | Actualites.fr',description:'Les dernières éditions sourcées de la Lettre du matin, transactions SEC et AMF.',noindex:!articles.length,body:'<h1>Actualités financières</h1><p class="lead">Les dernières éditions de la Lettre du matin, avec les documents réglementaires de référence.</p><p><a href="/actualites.xml">Flux des actualités (Atom)</a> · <a href="/analyses/">Analyses et guides</a> · <a href="/methode/">Méthode de publication</a></p>'+articles.map(a=>'<section><h2 class="h2"><a href="'+esc(a.url)+'">'+esc(a.headline)+'</a></h2><p><time datetime="'+esc(a.datePublished)+'">'+esc(a.datePublished)+'</time> · '+esc(a.description)+'</p></section>').join('')});
  files['actualites.xml'] = newsFeed(articles,newsNowIso);
  enrichSeo(files, dir);
  const maillage = auditDirectoryLinks(files);
  if (maillage.orphelines.length) throw Error("Fiches indexables orphelines : " + maillage.orphelines.slice(0,10).join(", "));
  files['404.html'] = page404();
  Object.assign(files, sitemaps(Object.keys(files).filter(k => !/<meta name="robots" content="noindex/i.test(files[k])), nowIso));
  files['sitemap-news.xml'] = newsSitemap(letters, files, newsNowIso);
  seoGate(files);
  const retention = retentionData(dir, forbes, files, nowIso, popularity);
  files['retention/donnees.json'] = JSON.stringify(retention);
  return { files, retentionHtml: retentionHome(retention), discoveryHtml: discovery(files, dir, nowIso), stats: { ...stats, maillage, intentions, croisements, elus: elus.recent.length, milliardaires: md.declarations.length } };
}









