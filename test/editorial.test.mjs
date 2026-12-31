import test from 'node:test';
import assert from 'node:assert/strict';
import {editorialWindows,checkedFact,draftFromEvidence,editorAction,releaseDecision,confirmPublication} from '../lib/editorial.mjs';
// Fixture fictive : uniquement pour la logique métier, jamais pour publication.
const row={id:'sec:fixture',accession:'fixture',source:'sec',url:'https://www.sec.gov/Archives/edgar/data/1/fixture.htm',issuer:{name:'Société fictive'},date:'2026-12-30',filingDate:'2026-12-30',direction:'vente',shares:2000,value:200000,currency:'USD',codeLabel:'Vente sur le marché'};
const now='2026-12-31T05:35:00Z', until='2026-12-31T07:00:00Z';
const make=(opts={})=>draftFromEvidence({rows:[row],day:'2026-12-31',slot:0,now,...opts});
const decide=(a,opts={})=>releaseDecision(a,{rows:[row],now:until,...opts});
test('Horaires Paris hiver et été et trois créneaux',()=>{
  assert.deepEqual(editorialWindows('2026-12-31').map(s=>s.release),['2026-12-31T07:00:00.000Z','2026-12-31T11:30:00.000Z','2026-12-31T17:30:00.000Z']);
  assert.deepEqual(editorialWindows('2027-07-01').map(s=>s.release),['2027-07-01T06:00:00.000Z','2027-07-01T10:30:00.000Z','2027-07-01T16:30:00.000Z']);
  assert.throws(()=>editorialWindows('2026-02-31'));
});
test('La rédaction a lieu dans son créneau, aucune validation personnelle par défaut',()=>{
  const [a]=make();assert.equal(a.status,'scheduled');assert.equal(a.reviewedAt,null);assert.equal(a.publishedAt,null);
  assert.deepEqual(make({now:'2026-12-31T06:16:00Z'}),[]);
});
test('Silence de Max : prêt seulement à échéance, sans signature personnelle',()=>{
  const [a]=make();assert.equal(decide(a,{now:'2026-12-31T06:59:59Z'}).status,'scheduled');
  const ready=decide(a);assert.equal(ready.status,'ready');assert.equal(ready.reviewedAt,null);
  assert.throws(()=>confirmPublication(ready,{version:ready.version,publicVersion:0,now:until}));
  const pub=confirmPublication(ready,{version:ready.version,publicVersion:ready.version,now:until});
  assert.equal(pub.status,'published');assert.equal(pub.publishedAt,'2026-12-31T07:00:00.000Z');assert.equal(pub.reviewedAt,null);
});
test('Blocage éditorial et reprise, contrôle de version et identité',()=>{
  const [a]=make();const args={action:'hold',version:a.version,now,actor:'max-wog'};
  assert.throws(()=>editorAction(a,{...args,actor:'system'}));assert.throws(()=>editorAction(a,{...args,version:0}));
  const held=editorAction(a,args);assert.equal(decide(held),held);
  assert.equal(decide(editorAction(held,{...args,action:'resume',version:held.version})).status,'ready');
});
test('Une source modifiée, manquante ou ambiguë bloque la publication',()=>{
  const [a]=make();
  for(const rows of [[],[{...row,value:1}], [row,row]])assert.equal(decide(a,{rows}).status,'held');
});
test('URL usurpée, devises ambiguës, absence de chiffre et date future : rejet',()=>{
  for(const r of [{...row,url:'https://www.sec.gov.evil.test/Archives/edgar/data/1/foo'},{...row,currency:'?'},{...row,value:NaN},{...row,filingDate:'2028-01-01'}]){
    assert.equal(make({rows:[r]}).length,0);
  }
  assert.equal(checkedFact({...row,source:'amf'}),null);
});
test('Dédoublonnage par accession et plafond, pas de production de remplissage',()=>{
  const [a]=make();assert.deepEqual(make({existing:[a]}),[]);
  assert.deepEqual(make({rows:[row,{...row,id:'second',url:row.url.replace('fixture.htm','autre.htm')}]}),[]);
  assert.deepEqual(make({rows:[{...row,value:99999}]}),[]);
});
test('Texte modifié automatiquement sans relecture : arrêt',()=>{
  const [a]=make();assert.equal(decide({...a,content:{...a.content,title:'Titre inventé'}}).status,'held');
});
test('Correction effective par Max après publication : date initiale préservée',()=>{
  const ready=decide(make()[0]);const a=confirmPublication(ready,{version:ready.version,publicVersion:ready.version,now:until});
  const later='2026-12-31T09:00:00.000Z', content={...a.content,title:'Titre corrigé'};
  const c=editorAction(a,{action:'correct',content,version:a.version,now:later,actor:'max-wog'});
  assert.equal(c.publishedAt,a.publishedAt);assert.equal(c.reviewedAt,later);
  const cReady=decide(c,{now:later});
  const p=confirmPublication(cReady,{version:cReady.version,publicVersion:cReady.version,now:later});
  assert.equal(p.publishedAt,a.publishedAt);assert.equal(p.modifiedAt,later);assert.equal(p.reviewedAt,later);
});
test('Correction sans source ou HTML injecté rejetée',()=>{
  const [a]=make();for(const content of [{...a.content,sources:[]},{...a.content,title:'<script>'}]){
    assert.throws(()=>editorAction(a,{action:'correct',content,version:a.version,now,actor:'max-wog'}));
  }
});
