import test from 'node:test';
import assert from 'node:assert/strict';
import { historyRows,monthlyHistory,declaredRoles,addEntityHistories } from '../lib/historiques.mjs';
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
