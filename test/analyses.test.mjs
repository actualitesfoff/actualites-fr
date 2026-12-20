import test from 'node:test';
import assert from 'node:assert/strict';
import { analysesPages, linkAnalyses } from '../lib/analyses.mjs';
import { sitemaps } from '../lib/site.mjs';
test('Six analyses : canoniques, sources, Article, sitemap et liens réciproques', () => {
 const files=analysesPages();
 assert.equal(Object.keys(files).length,7);
 const sitemap=sitemaps(Object.keys(files),'2026-12-20')['sitemap-site.xml'];
 for (const [path,html] of Object.entries(files)) {
  const url='https://actualites.fr/'+path.replace('index.html','');
  assert.ok(html.includes('rel="canonical" href="'+url+'"'));
  assert.ok(sitemap.includes('<loc>'+url+'</loc>'));
  assert.doesNotMatch(html,/name="robots" content="noindex|\[Lien affilié/);
  if(path==='analyses/index.html') continue;
  const schemas=[...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  const article=schemas.find(s=>s['@type']==='Article');
  assert.ok(article.citation.length);
  assert.equal(article.mainEntityOfPage['@id'],url+'#webpage');
  assert.ok(files['analyses/index.html'].includes(path.replace('index.html','')));
  for(const src of article.citation) assert.ok(html.includes(src));
 }
 const fixtures={'societe/example/index.html':'<main>Plan 10b5-1 ; déclaration tardive</main>','dirigeant/example/index.html':'<main>Sans opération</main>'};
 linkAnalyses(fixtures);
 assert.match(fixtures['societe/example/index.html'],/analyses\/plans-10b5-1/);
 assert.match(fixtures['societe/example/index.html'],/analyses\/declarations-tardives/);
 assert.doesNotMatch(fixtures['dirigeant/example/index.html'],/analyses\//);
});
