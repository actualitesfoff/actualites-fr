import test from 'node:test';
import assert from 'node:assert/strict';
import { retentionData, retentionHome, popularArticles } from '../lib/retention.mjs';
const date='2026-12-30';
const op=(x={})=>({id:'1',accession:'1',source:'sec',date,filingDate:date,direction:'vente',value:100,shares:10,price:10,currency:'USD',url:'https://www.sec.gov/x',owners:[{name:'Personne Test',cik:'1'}],...x});
const company={name:'Exemple <script>',slug:'exemple',ids:{ticker:'EX'},rows:[op(),op({accession:'2',direction:'achat',currency:'EUR'}),op({accession:'3',filingDate:'2026-12-23'}),op({accession:'4',url:'javascript:alert(1)'}),op({accession:'5',filingDate:'2027-01-01'})]};
const person={name:'Personne Test',key:'p',slug:'test'};
const dir={companies:new Map([['c',company]]),people:new Map([['p',person]]),personOf:()=> 'p'};
const files={'societe/exemple/index.html':'','dirigeant/test/index.html':''}; // use nonempty HTML below
for(const k of Object.keys(files))files[k]='<html></html>';
const d=retentionData(dir,[{slug:'fortune-test',display:'Fortune test',netWorthUsdBn:2}],files,'2026-12-30T12:00:00Z');
test('fenêtre 7 jours et documents officiels, devises séparées',()=>{assert.equal(d.start,'2026-12-24');assert.equal(d.recent.length,2);assert.equal(d.ranks['USD:vente'].length,1);assert.equal(d.ranks['EUR:achat'].length,1);assert.equal(d.ranks['USD:achat'].length,0)});
test('liens entités, alias et données fortune',()=>{assert.equal(d.entries.find(x=>x.kind==='dirigeant').ops.length,2);assert.equal(d.entries.find(x=>x.kind==='societe').aliases[0],'EX');assert.equal(d.entries.find(x=>x.kind==='fortune').worth,2);});
test('HTML sans JS, texte échappé et signalement des données limitées',()=>{const h=retentionHome(d);assert.match(h,/Exemple &lt;script&gt;/);assert.ok(!h.includes('javascript:'));assert.match(h,/date de dépôt/);assert.match(h,/Aucune opération chiffrée admissible/);assert.match(h,/aucun e-mail/);assert.match(h,/retention-compare/);});
test('état vide et fiche inexistante',()=>{const empty=retentionData(dir,[],{},'2026-12-30T12:00:00Z');assert.equal(empty.entries.length,0);assert.match(retentionHome(empty),/Aucun dépôt admissible/);});

test('popularité GA4 : seuil de confidentialité et fraîcheur, pas de classement fictif',()=>{const p={provider:'ga4',property:'properties/571069193',complete:true,start:'2026-12-19',end:'2026-12-30',rows:[{path:'/analyses/exemple/',views:5,users:3},{path:'/analyses/faible/',views:9,users:1}]};const fs={'analyses/exemple/index.html':'<h1>Exemple</h1>','analyses/faible/index.html':'<h1>Faible</h1>'};assert.equal(popularArticles(p,fs,'2026-12-31').length,1);assert.equal(popularArticles(p,fs,'2027-01-10').length,0);assert.equal(popularArticles({...p,complete:false},fs,'2026-12-31').length,0);});

test('identifiants de veille opaques, sans nom de déclarant brut',()=>{assert.match(d.recent[0].id,/^[a-f0-9]{64}$/);assert.ok(!d.recent[0].id.includes('Personne Test'));});
