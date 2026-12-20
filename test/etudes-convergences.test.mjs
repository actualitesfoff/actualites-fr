import test from 'node:test';
import assert from 'node:assert/strict';
import {convergenceStats,convergencePages,CLUSTERS,CONCENTRATION} from '../lib/etudes-convergences.mjs';
// Fixtures fictives strictement réservées aux tests.
const base={source:'sec',date:'2026-12-15',direction:'achat',url:'https://www.sec.gov/a',owners:[{name:'A',cik:'1'}],id:'a'};
const b={...base,id:'b',url:'https://www.sec.gov/b',owners:[{name:'B',cik:'2'}]};
const c={key:'c',slug:'societe-c',name:'C & Co',rows:[base,base,b,{...b,id:'b2'},{...base,id:'joint',owners:[{name:'A',cik:'1'},{name:'B',cik:'2'}]},{...base,id:'auto',planAuto:'espp'},{...base,id:'futur',date:'2026-12-21'},{...base,id:'sale',direction:'vente'}]};
const dir={companies:new Map([['c',c]]),people:new Map([['1',{cik:'1',key:'1'}],['2',{cik:'2',key:'2'}]]),personOf:(r,o)=>o.cik};
test('Convergences : deux identifiants, deux documents, dédoublonnage, exclusion conjoint et plan automatique',()=>{
 const r=convergenceStats(dir,'2026-12-20');
 assert.equal(r.clusters[0].groups,1);assert.equal(r.clusters[0].atLeast3,0);assert.equal(r.clusters[0].excluded,2);
 assert.equal(r.clusters[0].examples[0].buyers,2);assert.equal(r.clusters[0].examples[0].documents,2);
 assert.equal(r.concentration.find(x=>x.direction==='achat').total,5);
 assert.equal(r.concentration.find(x=>x.direction==='vente').total,1);
 const same={...b,url:base.url};
 assert.equal(convergenceStats({...dir,companies:new Map([['c',{...c,rows:[base,same]}]])},'2026-12-20').clusters[0].groups,0);
});
test('Pages et CSV : résultats distincts, sources officielles, noindex vide',()=>{
 const f=convergencePages(dir,'2026-12-20');assert.match(f[CLUSTERS+'index.html'],/C &amp; Co/);
 assert.match(f[CLUSTERS+'index.html'],/www.sec.gov\/b/);assert.match(f[CONCENTRATION+'statistiques.csv'],/sec,achat,5,1,5,5,5/);
 const empty=convergencePages({companies:new Map()},'2026-12-20');assert.match(empty[CLUSTERS+'index.html'],/noindex/);assert.equal(empty[CONCENTRATION+'statistiques.csv'],undefined);
});
