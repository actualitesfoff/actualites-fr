import test from 'node:test';
import assert from 'node:assert/strict';
import {regulatoryStats,regulatoryPages,linkRegulatoryStudies,PLAN_PATH,DELAI_PATH} from '../lib/etudes-reglementaires.mjs';
// Fixtures fictives strictement réservées au test de logique.
const s={source:'sec',id:'s',url:'https://www.sec.gov/test',date:'2026-12-10',direction:'vente',plan10b5_1:'note'};
const a={source:'amf',id:'a',url:'https://bdif.amf-france.org/test',date:'2026-12-10',receptionDate:'2026-12-15'};
const fixture={companies:new Map([['c',{rows:[s,s,{...s,id:'s2',plan10b5_1:'document'},{...s,id:'s3',plan10b5_1:null},{...s,id:'s4',direction:'achat'},{...s,id:'s5',date:'2027-01-01'},a,{...a,id:'a2',receptionDate:'2026-12-16'},{...a,id:'a3',receptionDate:'2026-12-09'},{...a,id:'a4',receptionDate:'2026-12-21'},{...a,id:'a5',date:'2025-01-01'},{...a,id:'a6',date:'2026-12-32'}]}]])};
test('Dédoublonnage, catégories exclusives, dates et dénominateurs',()=>{
 const r=regulatoryStats(fixture,'2026-12-20T08:00:00Z');
 assert.deepEqual(r.plans,[{month:'2026-12',total:3,docs:1,note:1,document:1,nonSignale:1}]);
 assert.deepEqual(r.delais,[{month:'2026-12',total:4,docs:1,court:1,moyen:1,long:0,tresLong:0,inconnu:2}]);
});
test('CSV et Dataset uniquement avec résultats, limites et maillage',()=>{
 const files=regulatoryPages(fixture,'2026-12-20T08:00:00Z');
 assert.match(files[PLAN_PATH+'statistiques.csv'],/2026-12,3,1,1,1,1/);
 assert.match(files[DELAI_PATH+'index.html'],/1 ligne sur 2/);
 assert.match(files[PLAN_PATH+'index.html'],/"@type":"Dataset"/);
 assert.match(files[DELAI_PATH+'index.html'],/ne détermine pas une irrégularité/);
 files['analyses/index.html']='<main></main>';linkRegulatoryStudies(files);assert.match(files['analyses/index.html'],/delais-amf-statistiques/);
 const empty=regulatoryPages({companies:new Map()},'2026-12-20');
 assert.match(empty[PLAN_PATH+'index.html'],/noindex/);assert.equal(empty[PLAN_PATH+'statistiques.csv'],undefined);
});
