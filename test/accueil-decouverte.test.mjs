import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildSite } from '../lib/site.mjs';
import { discovery } from '../lib/accueil-decouverte.mjs';

// Données fictives réservées aux tests de routage.
const nowIso='2026-12-20T12:00:00Z';
const row={id:'test',source:'sec',date:'2026-12-15',filingDate:'2026-12-16',issuer:{name:'Example & Co',cik:'0000000200'},owners:[{name:'Example Person',cik:'0000000123',roles:['Directeur']}],code:'P',direction:'achat',shares:1,value:20,price:20,url:'https://www.sec.gov/Archives/test'};
const site=rows=>buildSite({state:{insiders:rows},portfolio:{companies:[]},nowIso});
test('Accueil : liens directs et sourcés, une seule fiche par identité',()=>{
  const {discoveryHtml:h,files}=site([row,{...row,id:'second'}]);
  assert.match(h,/Example &amp; Co/);
  assert.equal(h.split('<li>').length-1,1);
  assert.ok(h.includes(row.url));
  for (const [,path] of h.matchAll(/href="(\/[^"]+)"/g)) {
    assert.ok(files[path.slice(1)+'index.html']);
    assert.ok(files['sitemap-site.xml'].includes('<loc>https://actualites.fr'+path+'</loc>'));
  }
  assert.match(h,/href="\/dirigeant\//);
  assert.match(h,/href="\/societe\//);
});
test('Accueil : ne pas exposer de destination absente, future ou non sourcée',()=>{
  assert.equal(discovery({'sitemap-site.xml':''},{companies:new Map()},nowIso),'');
  for(const rows of [[],[{...row,filingDate:'2027-01-01'}],[{...row,url:'https://example.org/'}]]) {
    assert.ok(!site(rows).discoveryHtml.includes('Example Person'));
  }
});
test('Anciennes adresses : redirections exactes uniquement, flux et annuaires disponibles',()=>{
  const {files}=site([]);
  const rules=readFileSync(new URL('../site/_redirects',import.meta.url),'utf8').trim().split('\n');
  const expected = new Map([
    ['/feed','/analyses.xml'], ['/feed/','/analyses.xml'],
    ['/rss','/analyses.xml'], ['/rss/','/analyses.xml'], ['/rss.xml','/analyses.xml'],
    ['/societe','/societes/'], ['/societe/','/societes/'],
    ['/dirigeant','/dirigeants/'], ['/dirigeant/','/dirigeants/'],
    ['/politique-de-confidentialite','/confidentialite/'],
    ['/politique-de-confidentialite/','/confidentialite/'],
    ['/apple-touch-icon-precomposed.png','/apple-touch-icon.png'],
  ]);
  assert.equal(rules.length, expected.size);
  for(const line of rules){
    const [from,to,status]=line.split(' ');
    assert.ok(expected.has(from), 'Source inattendue : '+from);
    assert.equal(status,'301');
    const url=new URL(to);
    assert.equal(url.origin,'https://actualites.fr');
    assert.equal(url.pathname, expected.get(from));
    expected.delete(from);
    const file = url.pathname.slice(1)+(to.endsWith('/')?'index.html':'');
    assert.ok(files[file] || existsSync(new URL('../site/'+file, import.meta.url)));
  }
  assert.equal(expected.size, 0);
  for (const name of ['favicon.png', 'apple-touch-icon.png']) {
    assert.equal(readFileSync(new URL('../site/'+name, import.meta.url)).subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  }
  assert.equal(readFileSync(new URL('../site/favicon.ico', import.meta.url)).subarray(0,4).toString('hex'), '00000100');
  const robots=readFileSync(new URL('../site/robots.txt',import.meta.url),'utf8');
  for(const name of ['sitemap.xml','sitemap-site.xml']) assert.ok(robots.includes('Sitemap: https://actualites.fr/'+name+'\n'));
});
