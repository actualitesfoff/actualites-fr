import test from 'node:test';
import assert from 'node:assert/strict';
import { fortuneRelations,addFortuneRelations } from '../lib/relations-fortunes.mjs';
// Fixtures fictives, uniquement pour tester la logique de rapprochement.
const f=(name,slug)=>({name,display:name,url:'https://actualites.fr/milliardaires/'+slug+'/'});
const a=f('Exemple A','exemple-a'),b=f('Exemple B','exemple-b');
const entry=(extra={})=>({cik:'123',emetteurCik:'456',emetteur:'Société fictive',derniereDeclaration:'2026-01-01',relation:'director',...extra});
const config=sec=>({verifieLe:'2026-12-09',sec});
test('Registre : CIK normalisé, doublon par couple, exclusion des collisions et dates incohérentes',()=>{
 const rows=fortuneRelations([a,b],config({'Exemple A':[entry(),entry({cik:'0000000123'}),entry({emetteurCik:'789',derniereDeclaration:'2026-12-31'})]}));
 assert.equal(rows.length,1);assert.equal(rows[0].person,'0000000123');assert.match(rows[0].source,/CIK=0000000456$/);
 assert.equal(fortuneRelations([a,b],config({'Exemple A':[entry()],'Exemple B':[entry()]})).length,0);
});
test('Liens : CIK uniquement, aucune fiche noindex, dates et registre explicites',()=>{
 const company={name:'Société fictive',slug:'societe',source:'sec',ids:{cik:'456'}},p={name:'Exemple A',slug:'a',cik:'123'},homonyme={name:'Exemple A',slug:'b',cik:'999'};
 const dir={companies:new Map([['c',company]]),people:new Map([['p',p],['h',homonyme]])};
 const files={'societe/societe/index.html':'<main></main>','dirigeant/a/index.html':'<main></main>','dirigeant/b/index.html':'<main></main>','milliardaires/index.html':'<main></main>'};
 addFortuneRelations(files,dir,[a],config({'Exemple A':[entry()]}));
 assert.match(files['societe/societe/index.html'],/dirigeant\/a\//);assert.match(files['dirigeant/a/index.html'],/societe\/societe\//);assert.doesNotMatch(files['dirigeant/b/index.html'],/Rapprochements/);assert.match(files['relations-fortunes/index.html'],/2026-01-01/);assert.match(files['milliardaires/index.html'],/relations-fortunes/);
 const excluded={'societe/societe/index.html':'<meta name="robots" content="noindex"><main></main>','dirigeant/a/index.html':'<main></main>'};addFortuneRelations(excluded,dir,[a],config({'Exemple A':[entry()]}));assert.doesNotMatch(excluded['relations-fortunes/index.html'],/href="\/societe\/societe\//);
});
