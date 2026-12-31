import test from 'node:test';
import assert from 'node:assert/strict';
import { letterNews, letterNewsSchema, newsSitemap } from '../lib/google-news.mjs';
import { letterPage } from '../lib/pages.mjs';
import { buildSite } from '../lib/site.mjs';
import { newsVisuals, renderNewsVisual } from '../lib/news-visual.mjs';

// Donnée fictive de qualification uniquement, aucun résultat financier réel.
const item = {id:'fixture',source:'sec',accession:'test',date:'2026-12-29',filingDate:'2026-12-29',
  issuer:{name:'Example',cik:'0'},owners:[],direction:'vente',value:1,shares:1,price:1,
  url:'https://www.sec.gov/Archives/test',urls:['https://www.sec.gov/Archives/test']};
const letter = (date, time, patch = {}) => ({date,genereeLe:time,periode:{from:date,to:date},
  france:{declarations:0,cessions:[],achats:[],tardives:[],cessionsTotal:0,achatsTotal:0,remises:0},
  etatsUnis:{documents:1,ventes:[item],achats:[],ventesTotal:1,achatsTotal:0},sources:{},...patch});
const recent = letter('2026-12-30','2026-12-30T05:30:00Z');
const old = letter('2026-12-28','2026-12-28T05:30:00Z');
const now = '2026-12-31T05:30:00Z';
const pages = (...letters) => Object.fromEntries(letters.map(l=>['lettre/'+l.date+'/index.html',letterPage(l)]));
test('News : édition sourcée originale, URL canonique et date de publication sans date inventée', ()=>{
  const a = letterNews(recent), html = letterPage(recent);
  assert.equal(a.headline,'Lettre du matin : transactions déclarées des dirigeants chez Example');
  assert.match(html, /"@type":"NewsArticle"/);
  assert.match(html, /<time datetime="2026-12-30">/);
  assert.equal(JSON.parse(letterNewsSchema(a)).datePublished,'2026-12-30');
  assert.match(html, /<h1>Lettre du matin : transactions déclarées des dirigeants chez Example<\/h1>/);
});
test('News : fenêtre stricte de 48 h, pas de date future, doublons exclus', ()=>{
  const future = letter('2027-01-01','2027-01-01T05:30:00Z');
  const boundary = letter('2026-12-29','2026-12-29T05:30:00Z');
  const xml = newsSitemap([old,recent,recent,future,boundary],pages(old,recent,future,boundary),now);
  assert.equal((xml.match(/<news:news>/g)||[]).length,1);
  assert.ok(xml.includes('<news:publication_date>2026-12-30</news:publication_date>'));
  assert.ok(!xml.includes('2026-12-28') && !xml.includes('2026-12-29') && !xml.includes('2027-01-01'));
  assert.ok(newsSitemap([recent],pages(recent),'2027-01-02T05:30:01Z').includes('<urlset'));
  assert.ok(!newsSitemap([recent],pages(recent),'2027-01-02T05:30:01Z').includes('<news:news>'));
});
test('News : aucun aperçu, date invalide, édition vide ou source non officielle', ()=>{
  const empty = {...recent,etatsUnis:{...recent.etatsUnis,ventes:[],documents:0}};
  const external = {...recent,etatsUnis:{...recent.etatsUnis,ventes:[{...item,urls:['https://example.com/Archives/test']}]}};
  for (const l of [{...recent,apercu:true},{...recent,genereeLe:'2026-12-30'}, {...recent,date:'2026-12-31'},empty,external]) assert.equal(letterNews(l),null);
});
test('News : exclusion URL absente, noindex ou non canonique', ()=>{
  const key='lettre/2026-12-30/index.html', html=letterPage(recent);
  for (const f of [{},{[key]:html.replace('</head>','<meta name="robots" content="noindex"></head>')},{[key]:html.replace('rel="canonical" href="https://actualites.fr/lettre/2026-12-30/"','rel="canonical" href="https://actualites.fr/"')}]) assert.ok(!newsSitemap([recent],f,now).includes('<news:news>'));
  assert.throws(()=>newsSitemap([recent],pages(recent),'invalid'));
});
test('News : assemblage, sitemap ordinaire conservé et seule édition récente sélectionnée', ()=>{
  const {files} = buildSite({state:{},letters:[recent,old],portfolio:{companies:[]},nowIso:recent.genereeLe,newsNowIso:now});
  assert.ok(files['sitemap.xml'].includes('sitemap-news.xml'));
  assert.ok(files['sitemap-site.xml'].includes('lettre/2026-12-28/'));
  assert.ok(files['sitemap-news.xml'].includes('lettre/2026-12-30/'));
  assert.ok(!files['sitemap-news.xml'].includes('lettre/2026-12-28/'));
  assert.ok(!files['sitemap-news.xml'].includes('/societe/'));
});

test('News : images originales de trois proportions, données réelles de l’édition et indices HTML', ()=>{
 const {files}=buildSite({state:{},letters:[recent],portfolio:{companies:[]},nowIso:recent.genereeLe,newsNowIso:now});
 const vis=newsVisuals(recent);
 assert.equal(vis.length,3);
 assert.deepEqual(vis.map(v=>[v.width,v.height]),[[1200,675],[1200,900],[1200,1200]]);
 for(const v of vis){
  const image=files[v.path];assert.ok(Buffer.isBuffer(image));
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16),v.width);assert.equal(image.readUInt32BE(20),v.height);
  assert.notDeepEqual(image,renderNewsVisual({...v,sec:v.sec+1},recent.date));
 }
 assert.deepEqual(newsVisuals({...recent,france:{declarations:-1}}),[]);
 const html=files['lettre/2026-12-30/index.html'];
 assert.match(html,/max-image-preview:large/);assert.match(html,/og:image/);
 assert.match(html,/Arrêté à 06:30/);assert.match(html,/formulaires SEC et 0 déclarations AMF/);
 assert.equal(JSON.parse(letterNewsSchema(letterNews(recent))).image.length,3);
});
test('News : rubrique et flux de découverte sans duplication ni fiches de données', ()=>{
 const {files}=buildSite({state:{},letters:[recent,old],portfolio:{companies:[]},nowIso:recent.genereeLe,newsNowIso:now});
 const hub=files['actualites/index.html'];
 assert.match(hub,/rel="canonical" href="https:\/\/actualites.fr\/actualites\/"/);
 assert.match(hub,/href="https:\/\/actualites.fr\/lettre\/2026-12-30\/"/);
 assert.ok(files['sitemap-site.xml'].includes('/actualites/'));
 assert.equal((files['actualites.xml'].match(/<entry>/g)||[]).length,2);
 assert.ok(!files['actualites.xml'].includes('/societe/'));
});
