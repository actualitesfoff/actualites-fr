import test from 'node:test';
import assert from 'node:assert/strict';
import {weeklyStats,weeklyPage} from '../lib/hebdo.mjs';
// Données fictives strictement réservées aux tests.
const r={id:'a',source:'amf',date:'2026-12-14',url:'https://bdif.amf-france.org/test',direction:'achat'};
const dir={companies:new Map([['a',{key:'a',name:'A & B',slug:'a',rows:[r,r,{...r,id:'b',date:'2026-12-13',direction:'vente'},{...r,id:'c',date:'2026-12-21'},{...r,id:'d',date:'2026-12-20',flags:['date_posterieure']},{...r,id:'e',date:'2026-09-01'},{...r,id:'f',url:'https://example.com/'}]}]])};
test('Semaine civile : limites, documents distincts, dédoublonnage, exclusion des dates et sources invalides',()=>{
 const rows=weeklyStats(dir,'2026-12-20T08:00:00Z');
 assert.equal(rows.length,2);
 assert.deepEqual(rows.map(x=>[x.from,x.lines,x.buys,x.sales]),[['2026-12-14',1,1,0],['2026-12-07',1,0,1]]);
 assert.equal(rows[0].docs,1);
 assert.equal(rows[0].leaders[0].slug,'a');
 assert.equal(rows[0].partial,true);
 assert.equal(weeklyStats(dir,'2026-12-19T08:00:00Z')[0].partial,true);
});
test('Page : liens et contenu échappés, absence de données non indexable',()=>{
 const html=weeklyPage(dir,'2026-12-20T08:00:00Z');
 assert.match(html,/A &amp; B/);assert.match(html,/href="\/societe\/a\//);
 assert.match(html,/rel="canonical" href="https:\/\/actualites.fr\/barometre-hebdomadaire\//);
 assert.match(weeklyPage({companies:new Map()},'2026-12-20T08:00:00Z'),/name="robots" content="noindex/);
});
