import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,addDirectoryLinks,auditDirectoryLinks} from '../lib/maillage.mjs';
const html='<html><head></head><main><h1>Fiche</h1></main></html>';
const c={key:'c',name:'Émetteur & Co',slug:'emetteur',source:'amf',people:new Set(['p','q','r'])};
const p={key:'p',name:'Émile',slug:'emile',companies:new Set(['c'])};
const q={key:'q',name:'Émile',slug:'emile-2',companies:new Set(['c'])};
const r={key:'r',name:'Exclu',slug:'exclu',companies:new Set(['c'])};
const dir={companies:new Map([['c',c]]),people:new Map([['p',p],['q',q],['r',r]])};
test('Maillage : noms accentués, homonymes distincts, sources noindex exclues, sociétés communes seulement',()=>{
 const files={'societes/index.html':html,'dirigeants/index.html':html,'societe/emetteur/index.html':html,'dirigeant/emile/index.html':html,'dirigeant/emile-2/index.html':html,'dirigeant/exclu/index.html':html.replace('</head>','<meta name="robots" content="noindex, follow"></head>')};
 assert.equal(initial('Émile'),'e');assert.equal(initial('12 Co'),'0-9');
 addDirectoryLinks(files,dir);
 assert.match(files['societes/e/index.html'],/Émetteur &amp; Co/);
 assert.match(files['dirigeants/e/index.html'],/emile-2/);
 assert.doesNotMatch(files['dirigeants/e/index.html'],/Exclu/);
 assert.match(files['dirigeant/emile/index.html'],/emile-2/);
 assert.doesNotMatch(files['dirigeant/emile/index.html'],/exclu/);
 assert.deepEqual(auditDirectoryLinks(files),{indexables:3,atteignables:3,orphelines:[]});
 files['dirigeant/perdu/index.html']=html;
 assert.deepEqual(auditDirectoryLinks(files).orphelines,['dirigeant/perdu/index.html']);
});
test('Annuaire vide : aucun faux résultat',()=>{
 const files={'societes/index.html':html,'dirigeants/index.html':html};
 addDirectoryLinks(files,{companies:new Map(),people:new Map()});
 assert.equal(Object.keys(files).length,2);
});
