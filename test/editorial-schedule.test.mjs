import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceRows,planCycle} from '../lib/editorial-schedule.mjs';
const now='2026-12-31T05:30:00Z', filingDate='2026-12-30';
const row={id:'sec4:1',source:'sec',status:'official_filing',accession:'0000000001-26-000001',
 url:'https://www.sec.gov/Archives/edgar/data/1/1.xml',issuer:{name:'Example',cik:'1'},date:filingDate,filingDate,
 direction:'vente',code:'S',codeLabel:'Vente',shares:1000,price:200,value:200000,form:'4',notes:[],security:'Common stock'};
const status={ok:true,lastAttempt:'2026-12-31T05:00:00Z',sources:{sec:{status:'ok',lastSuccess:'2026-12-31T05:00:00Z'}}};
test('draft only for complete fresh source, never for partial or stale scan',()=>{
 const state={version:1,insiders:{a:row}};
 const rows=evidenceRows(state,status,now);
 assert.equal(rows.length,1);
 assert.equal(evidenceRows(state,{...status,lastAttempt:'2026-12-30T20:00:00Z'},now),null);
 assert.equal(evidenceRows(state,{...status,sources:{sec:{status:'partiel',lastSuccess:status.lastAttempt}}},now),null);
 assert.equal(evidenceRows({version:1,insiders:{a:row,b:{...row,id:'different'}}},status,now).length,0);
 const draft=planCycle({rows,existing:[],now}).drafts[0];
 assert.equal(draft.status,'scheduled');assert.equal(draft.releaseAt,'2026-12-31T07:00:00.000Z');
 assert.equal(planCycle({rows,existing:[draft],now}).drafts.length,0);
 const after=planCycle({rows,existing:[draft],now:'2026-12-31T07:00:00Z'});
 assert.equal(after.changes[0].next.status,'ready');assert.equal(after.changes[0].next.publishedAt,null);
 assert.equal(planCycle({rows:null,existing:[draft],now:'2026-12-31T07:00:00Z'}).changes.length,0);
});
test('winter UTC and summer UTC slots; wrong hour does not draft',()=>{
 const summer={...row,filingDate:'2026-07-01',date:'2026-07-01'};
 assert.equal(planCycle({rows:[summer],existing:[],now:'2026-07-01T04:30:00Z'}).drafts[0].releaseAt,'2026-07-01T06:00:00.000Z');
 assert.equal(planCycle({rows:[summer],existing:[],now:'2026-07-01T05:30:00Z'}).drafts.length,0);
});
