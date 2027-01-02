import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseOwnershipXML, insiderRows, normalizeInsiderRow, rankInsiders} from '../lib/form4.mjs';
import {letterPage, letterMarkdown, buildPages} from '../lib/pages.mjs';
import {corrigerJournal} from '../lib/journal.mjs';
const accession='0001104659-26-141672';
const xml=readFileSync(new URL('./transcode-fixture.xml',import.meta.url),'utf8');
const letter=JSON.parse(readFileSync(new URL('./transcode-letter.json',import.meta.url),'utf8'));
const row=()=>insiderRows(parseOwnershipXML(xml),{accession,filingDate:'2026-12-30'})[0];
test('SEC Table II note is convertible debt, not an ordinary purchase',()=>{
 const r=row();
 assert.equal(r.direction,'autre');
 assert.equal(r.value,null);
 assert.equal(r.price,null);
 assert.equal(r.shares,null);
 assert.match(r.codeLabel,/1 000 000/);
 assert.equal(rankInsiders([r],{nowMs:Date.parse('2027-01-02')}).achats.length,0);
});
test('existing bad row is corrected idempotently; ordinary purchases survive',()=>{
 const old={...row(),direction:'achat',shares:1e6,price:1e6,value:1e12,codeLabel:'Achat'};
 const corrected=normalizeInsiderRow(old);
 assert.equal(corrected.value,null);
 assert.equal(corrected.direction,'autre');
 assert.deepEqual(normalizeInsiderRow({...corrected}),corrected);
 const normal={source:'sec',table:'action',code:'P',direction:'achat',shares:200,price:20,value:4000,security:'Common Stock'};
 assert.equal(normalizeInsiderRow(normal).value,4000);
 assert.equal(normal.direction,'achat');
});
test('archived letter is corrected in HTML and text, not rewritten at source',()=>{
 const html=letterPage(letter); const md=letterMarkdown(letter);
 for(const t of [html,md]){
  assert.doesNotMatch(t,/1[\s\u202f\u00a0]000[\s\u202f\u00a0]000[\s\u202f\u00a0]000[\s\u202f\u00a0]000/);
  assert.match(t,/emprunt convertible/i);
  assert.match(t,/1[\s\u202f\u00a0]000[\s\u202f\u00a0]000/);
 }
 assert.equal(letter.etatsUnis.achatsTotal,44);
});
test('existing journal removes stale false buy even without new SEC filing',()=>{
 const result=corrigerJournal([{id:'sec:'+accession,type:'achat',montant:1e12,texte:'Achat'}],[row()]);
 assert.equal(result[0].montant,null);
 assert.equal(result[0].type,'autre');
});
test('company and declarant pages keep loan source without false purchases',()=>{
 const r=row();
 const {files}=buildPages({rows:[r],letters:[letter],portfolio:{companies:[]},billionaires:{},nowIso:'2027-01-02T10:00:00Z'});
 for(const key of ['societe/transcode-therapeutics-inc/index.html','dirigeant/defj-llc/index.html']){
  const page=files[key];
  assert.match(page,/Emprunt convertible — principal 1 000 000 USD/);
  assert.doesNotMatch(page,/1[\s\u202f\u00a0]000[\s\u202f\u00a0]000[\s\u202f\u00a0]000[\s\u202f\u00a0]000/);
 }
});
test('unknown principal is not inferred from equal SEC numeric columns',()=>{
 const r=normalizeInsiderRow({table:'derive',security:'Convertible Promissory Note',code:'P',direction:'achat',shares:1e6,price:1e6,value:1e12,notes:[]});
 assert.equal(r.value,null); assert.equal(r.principalUSD,undefined);
 assert.equal(r.direction,'autre'); assert.doesNotMatch(r.codeLabel,/1 000 000/);
});
