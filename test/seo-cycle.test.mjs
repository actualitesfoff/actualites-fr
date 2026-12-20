import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyStats, studiesPages, enrichSeo, seoGate } from '../lib/seo-cycle.mjs';
import { sitemaps } from '../lib/site.mjs';
test('Baromètre : dédoublonnage par source, mois et dates aberrantes, CSV sans faux résultats',()=>{
 const r={id:'1',date:'2026-12-01',source:'sec',url:'https://www.sec.gov/test',direction:'vente',plan10b5_1:'document'};
 const dir={companies:new Map([['c',{key:'c',rows:[r,r,{...r,id:'2',date:'2026-12-32'},{...r,id:'3',flags:['date_posterieure']},{...r,id:'4',source:'amf',url:'https://bdif.amf-france.org/test',flags:['tardive:4']}]}]]),people:new Map()};
 const rows=monthlyStats(dir,'2026-12-20');
 assert.equal(rows.length,2);
 assert.equal(rows.find(r=>r.source==='sec').lines,1);
 assert.equal(rows.find(r=>r.source==='amf').late,1);
 assert.equal(rows.find(r=>r.source==='sec').plans,1);
 const pages=studiesPages(dir,'2026-12-20');
 assert.match(pages['barometre-declarations/statistiques.csv'],/2026-12,sec,1,0,1/);
 const empty=studiesPages({companies:new Map()},'2026-12-20');
 assert.match(empty['barometre-declarations/index.html'],/noindex/);
 assert.equal(empty['barometre-declarations/statistiques.csv'],undefined);
});
test('Contrôle SEO : canonique manquante complétée, indexation et sitemap cohérents',()=>{
 const files={'methode/index.html':'<html><head></head><body></body></html>','barometre-declarations/index.html':'<meta name="robots" content="noindex, follow">'};
 enrichSeo(files,{companies:new Map(),people:new Map()});
 Object.assign(files,sitemaps(['methode/index.html'],'2026-12-20'));
 assert.equal(seoGate(files).checked,2);
 files['sitemap-site.xml']=files['sitemap-site.xml'].replace('</urlset>','<url><loc>https://actualites.fr/barometre-declarations/</loc></url></urlset>');
 assert.throws(()=>seoGate(files),/Sitemap incohérent/);
});

import { analysesFeed } from '../lib/analyses.mjs';
test('Flux Atom éditorial : six entrées et date stable',()=>{const f=analysesFeed();assert.equal((f.match(/<entry>/g)||[]).length,6);assert.match(f,/2026-12-20T00:00:00Z/);assert.match(f,/https:\/\/actualites.fr\/analyses\.xml/);});
