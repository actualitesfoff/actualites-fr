import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSite } from '../lib/site.mjs';
import { buildDirectory } from '../lib/pages.mjs';
import { buildScanDocuments, scanDocumentIds } from '../lib/liens-scan.mjs';
import { scanLinks, scanOperations } from '../site/assets/liens-scan.mjs';
import { accueilStatique } from '../lib/accueil-statique.mjs';

// Fixtures fictives, uniquement pour la logique de rapprochement.
const date='2026-12-29'; const at='2026-12-30T12:00:00Z';
const op=(id,issuer,owner,source='sec')=>({id,accession:id,source,issuer,owners:[owner],direction:'vente',code:'S',codeLabel:'Cession',currency:source==='amf'?'EUR':'USD',shares:10,price:100,value:1000,date,filingDate:date,url:source==='amf'?'https://bdif.amf-france.org/'+id:'https://www.sec.gov/Archives/'+id});
const a=op('one',{name:'Exemple A',cik:'0000000001'},{name:'Alex Test',cik:'0000000101',roles:['Director']});
const b=op('two',{name:'Exemple B',cik:'0000000002'},{name:'Alex Test',cik:'0000000102',roles:['Director']});
const c=op('three',{name:'Exemple FR',lei:'FR-TEST'},{name:'Prive Exemple personne liée à Alex Test'},'amf');
const d=op('four',{name:'Exemple FR',isin:'FR-ISIN'},{name:'Camille Test',roles:['Directeur']},'amf');
const e=op('five',{name:'Exemple FR',lei:'FR-TEST',isin:'FR-ISIN'},{name:'Camille Test',roles:['Directeur']},'amf');
const rows=[a,b,c,d,e];
const entry=(r,id=(r.source==='amf'?'amf:':'sec:')+r.accession)=>({id,at,publie:date,source:r.source==='amf'?'AMF':'SEC',societe:r.issuer.name,declarant:r===c?'Personne liée à Alex Test':r.owners[0].name,type:'vente',texte:'Cession',montant:1000,devise:r.currency,url:r.url});
const journal={generatedAt:at,entrees:[...rows.map(r=>entry(r)),entry(a,'sec:missing')]};
const dirigeants={generatedAt:at,ventes:[a,b],achats:[],france:{ventes:[c,d,e],achats:[]}};
const ids=scanDocumentIds({journal,dirigeants});
const doc=(dir)=>({scanDocuments:buildScanDocuments(dir,ids)});
const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');

test('Identifiants de documents, homonymes SEC et rapprochement AMF par ISIN/LEI',()=>{
  const dir=buildDirectory(rows); const index=doc(dir);
  const one=scanLinks(index,'sec:one','Alex Test'), two=scanLinks(index,'sec:two','Alex Test');
  assert.notEqual(one.declarant,two.declarant); assert.match(one.declarant,/alex-test-101\/$/); assert.match(two.declarant,/alex-test-102\/$/);
  assert.equal(scanLinks(index,'amf:four','Camille Test').societe,scanLinks(index,'amf:five','Camille Test').societe);
  assert.equal(scanLinks(index,'amf:four','Camille Test').declarant,scanLinks(index,'amf:five','Camille Test').declarant);
  assert.equal(scanLinks(index,'amf:three','Personne liée à Alex Test').declarant,null);
  assert.ok(scanLinks(index,'amf:three','Personne liée à Alex Test').societe);
  assert.equal(scanLinks(index,'sec:one','Nom différent').declarant,null);
  assert.deepEqual(scanLinks(index,'sec:missing','Alex Test'),{});
  assert.deepEqual(scanLinks(index,'__proto__','Alex Test'),{});
});
test('Document ambigu : aucun rapprochement de personne ; URL non locale refusée',()=>{
  const conflict={...b,accession:'one'};
  const index=doc(buildDirectory([a,conflict]));
  assert.deepEqual(scanLinks(index,'sec:one','Alex Test'),{societe:null,declarant:null});
  assert.deepEqual(scanLinks({scanDocuments:{'sec:one':{societe:'../../x',declarant:'https://x',nom:'Alex Test'}}},'sec:one','Alex Test'),{societe:null,declarant:null});
});
test('Rendu journal et radar : les deux liens existent dans les fichiers construits, masquage préservé',()=>{
  const portfolio={companies:[]}; const state={insiders:Object.fromEntries(rows.map(r=>[r.id,r]))};
  const {files}=buildSite({state,portfolio,nowIso:at,scanIds:ids});
  const pages=JSON.parse(files['societes/index.json']);
  const h=accueilStatique(html,{dirigeants,journal,pages});
  const scan=h.slice(h.indexOf('<section id="scan"'),h.indexOf('<section id="wallstreet"'));
  assert.match(scan,/id="radar-detail"[^>]*><strong><a class="entity-link" href="\/societe\/exemple-a\//);
  assert.match(scan,/id="radar-operations"[^>]*>/);
  const j=scan.slice(scan.indexOf('id="journal"'));
  assert.match(j,/href="\/dirigeant\/alex-test-101\/"/);
  assert.match(j,/href="\/dirigeant\/alex-test-102\/"/);
  assert.match(j,/Personne liée à Alex Test/);
  assert.match(j,/href="https:\/\/www.sec.gov\/Archives\/one"/);
  assert.doesNotMatch(scan,/Prive Exemple/);
  for(const [,url] of scan.matchAll(/href="(\/(?:societe|dirigeant)\/[a-z0-9-]+\/)"/g)) assert.ok(files[url.slice(1)+'index.html'],url);
  assert.equal(scanOperations(dirigeants).length,5);
  assert.equal(scanOperations({ventes:[{...a,currency:'BRL'}]})[0].currency,'BRL');
});
