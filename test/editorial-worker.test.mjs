import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {generateKeyPairSync,sign} from 'node:crypto';
import {editorAuthorized,machineAuthorized} from '../worker/editorial/auth.mjs';
import {getArticle,listArticles,listRevisions,insertArticle,saveArticle} from '../worker/editorial/store.mjs';
import {makeHandler} from '../worker/editorial/index.mjs';
import {draftFromEvidence,editorAction} from '../lib/editorial.mjs';
// D1-shaped adapter over actual SQLite; not a deployed D1 instance.
function db(){
  const raw=new DatabaseSync(':memory:');
  raw.exec(readFileSync(new URL('../worker/editorial/schema.sql',import.meta.url),'utf8'));
  return {raw,prepare(sql){const stmt=raw.prepare(sql);function bind(...args){return {first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})};}return bindWithArgs(bind);}};
}
function bindWithArgs(bind){return {...bind(),bind};}
const origin='https://editorial.example.test', email='reviewer@example.test', issuer='https://test.cloudflareaccess.com', aud='test-audience';
const env={EDITOR_ORIGIN:origin,ACCESS_ISSUER:issuer,ACCESS_AUD:aud,EDITOR_EMAIL:email,EDITORIAL_MACHINE_TOKEN:'a'.repeat(43)};
const now='2026-12-31T05:35:00.000Z';
// Fictitious fixtures exclusively for behavior tests.
const row={id:'sec:fixture',accession:'fixture',source:'sec',url:'https://www.sec.gov/Archives/edgar/data/1/fixture.htm',issuer:{name:'Société fictive'},date:'2026-12-30',filingDate:'2026-12-30',direction:'vente',shares:2000,value:200000,currency:'USD',codeLabel:'Vente sur le marché'};
const draft=()=>draftFromEvidence({rows:[row],day:'2026-12-31',slot:0,now})[0];
const request=(path,opts)=>new Request(origin+path,opts);
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...publicKey.export({format:'jwk'}),kid:'k1',alg:'RS256',use:'sig'};
const unix=Date.parse(now)/1000;
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function jwt(changes={},head={}){
 const h=b64({alg:'RS256',kid:'k1',...head}),p=b64({iss:issuer,aud:[aud],exp:unix+1000,iat:unix,nbf:unix,type:'app',email,sub:'unique-user',...changes});
 return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),privateKey).toString('base64url');
}
const fetcher=async url=>{assert.equal(url,issuer+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]});};
const check=token=>editorAuthorized(request('/',{headers:{'Cf-Access-Jwt-Assertion':token}}),env,{fetcher,now:Date.parse(now)});
test('Access: vérification cryptographique réelle et identité exacte',async()=>{
 assert.equal(await check(jwt()),true);
 for(const claims of [{email:'other@example.test'},{aud:['other']},{iss:'https://other.cloudflareaccess.com'},{exp:unix},{type:'org'},{nbf:unix+60},{sub:''}])assert.equal(await check(jwt(claims)),false);
 assert.equal(await check(jwt({},{alg:'none'})),false);
 const parts=jwt().split('.');parts[1]=b64({email});assert.equal(await check(parts.join('.')),false);
 assert.equal(await editorAuthorized(request('/',{headers:{'Cf-Access-Authenticated-User-Email':email}}),env,{fetcher}),false);
});
test('Jeton machine obligatoire et distinct de la session humaine',()=>{
 assert.equal(machineAuthorized(request('/'),env),false);
 assert.equal(machineAuthorized(request('/',{headers:{Authorization:'Bearer '+env.EDITORIAL_MACHINE_TOKEN}}),env),true);
 assert.equal(machineAuthorized(request('/',{headers:{Authorization:'Bearer '+'é'.repeat(43)}}),env),false);
});
test('SQLite: insertion idempotente, CAS et journal atomique immuable',async()=>{
 const DB=db(),a=draft();assert.equal(await insertArticle(DB,a),true);assert.equal(await insertArticle(DB,a),false);
 const next=editorAction(a,{action:'hold',version:1,now,actor:'max-wog'});
 assert.equal(await saveArticle(DB,a,next),true);assert.equal(await saveArticle(DB,a,next),false);
 assert.equal((await getArticle(DB,a.id)).status,'held');
 assert.deepEqual((await listRevisions(DB,a.id)).map(x=>x.version),[2,1]);
 assert.throws(()=>DB.raw.exec('DELETE FROM editorial_revisions'));
 assert.throws(()=>DB.raw.exec("UPDATE editorial_revisions SET document='{}'"));
});
test('Interface privée: refus anonyme, origine forgée, version concurrente et correction',async()=>{
 const DB=db(),a=draft(),config={...env,DB};await insertArticle(DB,a);
 const deny=makeHandler({authorize:async()=>false});
 assert.equal((await deny(request('/'),config)).status,403);
 const handle=makeHandler({authorize:async()=>true,clock:()=>now});
 const page=await handle(request('/article/'+a.id),config);
 assert.equal(page.status,200);assert.match(await page.text(),/Document original/);assert.match(page.headers.get('Cache-Control'),/no-store/);
 const post=(version,source=origin)=>request('/article/'+a.id,{method:'POST',headers:{Origin:source,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({action:'hold',version:String(version)})});
 assert.equal((await handle(post(1,'https://evil.test'),config)).status,403);
 assert.equal((await handle(post(1),config)).status,303);
 assert.equal((await handle(post(1),config)).status,409);
 assert.equal((await getArticle(DB,a.id)).status,'held');
});
test('Cycle machine: fraîcheur, quota borné, aucune publication ni fausse validation',async()=>{
 const DB=db(),config={...env,DB};let time=now;
 const handle=makeHandler({authorize:async()=>false,clock:()=>time});
 const rows=Array.from({length:6},(_,i)=>({...row,id:row.id+i,accession:row.accession+i,url:row.url.replace('fixture.htm','fixture'+i+'.htm')}));
 const run=(observedAt=time,token=env.EDITORIAL_MACHINE_TOKEN)=>handle(request('/system/run',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({rows,observedAt})}),config);
 assert.equal((await run(time,'wrong')).status,403);
 assert.equal((await run('2026-12-30T00:00:00Z')).status,422);
 assert.equal((await (await run()).json()).inserted,3);
 assert.equal((await (await run()).json()).inserted,0);
 time='2026-12-31T07:00:00.000Z';
 assert.deepEqual(await (await run()).json(),{inserted:0,ready:3,held:0,published:0});
 assert.ok((await listArticles(DB)).every(a=>a.status==='ready'&&a.publishedAt===null&&a.reviewedAt===null));
 assert.equal((await handle(request('/'),config)).status,403);
});
test('origine dédiée : assertion signée de la seule application, pas de simple en-tête email',async()=>{
 const cfg={...env,EDITOR_EMAIL:undefined,EDITOR_INTERNAL_ORIGIN:'https://backend.test',ACCESS_DEDICATED_POLICY:'true'};
 const validate=token=>editorAuthorized(new Request('https://backend.test/',{headers:{'X-Editorial-Access-Assertion':token}}),cfg,{fetcher,now:Date.parse(now)});
 assert.equal(await validate(jwt()),true);
 assert.equal(await validate(jwt({aud:['another-application']})),false);
 assert.equal(await validate(jwt({email:''})),false);
 assert.equal(await validate(jwt({type:'org'})),false);
 assert.equal(await editorAuthorized(new Request('https://backend.test/',{headers:{'Cf-Access-Authenticated-User-Email':email}}),cfg,{fetcher,now:Date.parse(now)}),false);
});
