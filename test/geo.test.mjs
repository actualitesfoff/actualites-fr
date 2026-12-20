import test from 'node:test';
import assert from 'node:assert/strict';
import { factualSummary, exceptionalFeed, llmsFiles, quarterRows } from '../lib/geo.mjs';
const row={id:'a',source:'amf',date:'2026-12-19',filingDate:'2026-12-19',accession:'123',url:'https://bdif.amf-france.org/test',direction:'vente',currency:'EUR',value:6000000};
const c={key:'c',slug:'test',name:'Test & Co',rows:[row,row,{...row,id:'b',date:'2026-11-01'},{...row,id:'c',date:'2027-01-01'}]};
test('Résumé : données dédupliquées, fenêtre fixée, aucune position nette supposée',()=>{
 const s=factualSummary(c,'societe','2026-12-20T00:00:00Z');
 assert.match(s,/1 cession déclarée/);assert.match(s,/Test &amp; Co/);assert.match(s,/couverture est partielle/);assert.match(s,/bdif.amf-france.org/);
});
test('Flux exceptionnel : un dépôt supérieur au seuil, identifiant stable',()=>{
 const f=exceptionalFeed({companies:new Map([['c',c]]),people:new Map()},'2026-12-20T00:00:00Z');
 assert.equal((f.match(/<entry>/g)||[]).length,1);assert.match(f,/5 M EUR/);assert.match(f,/Test &amp; Co/);
});
test('llms et trimestre : périmètre et sommes sans extrapolation',()=>{
 assert.match(llmsFiles()['llms.txt'],/pas des ventes réalisées/);
 const [q]=quarterRows([{month:'2026-10',source:'sec',lines:1,buys:1,sales:0,other:0,plans:0,late:0},{month:'2026-12',source:'sec',lines:2,buys:0,sales:2,other:0,plans:1,late:0}]);assert.equal(q.quarter,'2026-T4');assert.equal(q.lines,3);
});
