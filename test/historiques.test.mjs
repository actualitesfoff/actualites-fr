import test from 'node:test';
import assert from 'node:assert/strict';
import { historyRows,monthlyHistory,declaredRoles,addEntityHistories,monthlyAmounts } from '../lib/historiques.mjs';
// Fixtures fictives : aucune donnée de marché.
const row=(id,extra={})=>({id,source:'sec',date:'2026-12-10',direction:'achat',url:'https://www.sec.gov/Archives/test',owners:[{name:'Exemple',roles:['Directeur']}],...extra});
test('Chronologie : doublons, dates invalides/futures et liens non officiels exclus ; documents distincts',()=>{
 const rows=historyRows([row('1'),row('1'),row('2',{direction:'vente'}),row('3',{date:'2026-11-30',direction:'autre'}),row('4',{date:'2026-02-30'}),row('5',{date:'2026-12-21'}),row('6',{url:'https://example.com/'}),row('7',{flags:['date_posterieure']})],'2026-12-20');
 assert.equal(rows.length,3); const months=monthlyHistory(rows); assert.equal(months.length,2); assert.equal(months[0].achat,1); assert.equal(months[0].vente,1);assert.equal(months[0].documents.size,1); assert.equal(months[1].autre,1);
});
test('Fonctions : association par clés, pas par nom ; source par fonction, exclusion des fiches noindex',()=>{
 const c={key:'c',slug:'societe-test',name:'Société test'},p={key:'p',slug:'exemple',name:'Exemple',rows:[row('1'),row('2',{owners:[{name:'Exemple',roles:['Faux mandat'],key:'homonyme'}]})]};
 const dir={companies:new Map([['c',c]]),people:new Map([['p',p]]),keyOf:()=> 'c',personOf:(r,o)=>o.key||'p'};c.rows=[];
 const roles=declaredRoles(historyRows(p.rows,'2026-12-20'),p,dir);assert.equal(roles.length,1);assert.deepEqual([...roles[0].roles.keys()],['Directeur']);
 const files={'societe/societe-test/index.html':'<main></main>','dirigeant/exemple/index.html':'<main></main>'};addEntityHistories(files,dir,'2026-12-20');assert.match(files['dirigeant/exemple/index.html'],/Sociétés et fonctions déclarées/);assert.match(files['dirigeant/exemple/index.html'],/\/societe\/societe-test\//);assert.doesNotMatch(files['dirigeant/exemple/index.html'],/Faux mandat/);assert.match(files['dirigeant/exemple/index.html'],/Historique mensuel/);
 const excluded={'societe/societe-test/index.html':'<meta name="robots" content="noindex"><main></main>','dirigeant/exemple/index.html':'<main></main>'};addEntityHistories(excluded,dir,'2026-12-20');assert.doesNotMatch(excluded['dirigeant/exemple/index.html'],/Sociétés et fonctions déclarées/);
});

test('Montants mensuels : devises séparées, aucune compensation ni zéro inventé',()=>{
  const buy={source:'amf',table:'action',currency:'EUR',direction:'achat',value:10.25};
  const rows=[buy,buy,{...buy,currency:'USD',value:3},{...buy,direction:'vente',value:5},
    {...buy,table:'derive'},{...buy,value:null},{...buy,currency:'CHF'},{...buy,value:0},
    {...buy,source:'sec',currency:'EUR'},{...buy,direction:'vente',flags:['vente_impot']}];
  assert.equal(monthlyAmounts(rows,'achat'),'20,50 EUR · 3,00 USD · 5 hors total');
  assert.equal(monthlyAmounts(rows,'vente'),'5,00 EUR · 1 hors total');
  assert.equal(monthlyAmounts([{...buy,value:null}],'achat'),'1 hors total');
  assert.equal(monthlyAmounts([{...buy,value:1.23,source:'sec',currency:undefined}],'achat'),'1,23 USD');
});
test('Justificatifs par mois : dédoublonnage, cohérence du registre, liens vers les seules fiches admissibles',()=>{
  const a=row('a',{table:'action',value:15}), b=row('b',{url:'https://www.sec.gov/Archives/second',owners:[{name:'Masqué'}]});
  const rows=[a,a,b,row('c',{source:'amf'})];
  const c={key:'c',slug:'test',name:'Test',rows},p={key:'p',slug:'personne',name:'A & B',rows:[a]},q={key:'q',slug:'masque',name:'Masqué',rows:[b]};
  const dir={companies:new Map([['c',c]]),people:new Map([['p',p],['q',q]]),keyOf:()=> 'c',personOf:r=>r===a?'p':'q'};
  const files={'societe/test/index.html':'<main></main>','dirigeant/personne/index.html':'<main></main>','dirigeant/masque/index.html':'<meta name="robots" content="noindex"><main></main>'};
  addEntityHistories(files,dir,'2026-12-20');
  const html=files['societe/test/index.html'];
  assert.match(html,/15,00 USD/);
  assert.match(html,/Vérifier \(2\)/);
  assert.match(html,/personne\/">A &amp; B/);
  assert.doesNotMatch(html,/masque|AMF · document/);
  assert.equal(html.match(/www.sec.gov/g).length,2);
  assert.match(files['dirigeant/personne/index.html'],/societe\/test\//);
});

import { readFileSync } from 'node:fs';
import { parseOwnershipXML } from '../lib/form4.mjs';
// Documents SEC réels du dépôt, provenance dans fixtures/sec/README.md.
test('Form 4 : distinguer ventes, attribution gratuite et exercice d’options',()=>{
  const read = name => parseOwnershipXML(readFileSync(new URL('../fixtures/sec/form4-'+name+'.xml',import.meta.url),'utf8')).transactions.map(r=>({...r,source:'sec'}));
  const snow = read('snowflake-2022-12-13');
  assert.equal(monthlyAmounts(snow,'vente').replace(/\s/g,''),'30351309,77USD');
  for(const rows of [snow,read('374water-2025-04-30'),read('vertex-derive-2020-10-15')])
    assert.equal(monthlyAmounts(rows,'achat'),'');
});
