import test from 'node:test';
import assert from 'node:assert/strict';
import {makeProxy} from '../worker/editorial/proxy.mjs';
import {makeHandler} from '../worker/editorial/index.mjs';
const origin='https://redaction.actualites.fr', backend='https://actualites-editorial.actualites-test.workers.dev', path='/article/declaration-'+'a'.repeat(24);
const env={EDITOR_ORIGIN:origin,EDITOR_BACKEND:backend,EDITOR_EMAIL:'max@example.test'};
test('relai: fermé sans identité, et sans JWT; aucun accès à la route machine',async()=>{
 let calls=0;
 const handle=makeProxy({authorize:async()=>false,fetcher:async()=>{calls++;}});
 assert.equal((await handle(new Request(origin),env)).status,403);
 assert.equal((await makeProxy({authorize:async()=>true,fetcher:async()=>{calls++;}})(new Request(origin),env)).status,403);
 assert.equal((await handle(new Request(origin+'/system/run'),env)).status,404);
 assert.equal(calls,0);
});
test('relai: JWT signé transmis sans cookie ni identité forgée; protection noindex',async()=>{
 const handle=makeProxy({authorize:async()=>true,fetcher:async(url,opt)=>{
  assert.equal(url,backend+path);assert.equal(opt.redirect,'manual');
  assert.equal(opt.headers.get('X-Editorial-Access-Assertion'),'signed-jwt');
  assert.equal(opt.headers.get('Cookie'),null);assert.equal(opt.headers.get('Cf-Access-Authenticated-User-Email'),null);
  return new Response(null,{status:303,headers:{Location:path}});
 }});
 const res=await handle(new Request(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded','Cf-Access-Jwt-Assertion':'signed-jwt',Cookie:'do-not-forward','Cf-Access-Authenticated-User-Email':'forged'},body:'action=hold'}),env);
 assert.equal(res.status,303);assert.equal(res.headers.get('Location'),path);assert.match(res.headers.get('X-Robots-Tag'),/noindex/);
 const cross=await handle(new Request(origin+path,{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/x-www-form-urlencoded','Cf-Access-Jwt-Assertion':'signed-jwt'},body:'a=1'}),env);
 assert.equal(cross.status,403);
});
test('relai: redirection externe jamais répercutée',async()=>{
 const handle=makeProxy({authorize:async()=>true,fetcher:async()=>new Response(null,{status:303,headers:{Location:'https://evil.example'}})});
 assert.equal((await handle(new Request(origin,{headers:{'Cf-Access-Jwt-Assertion':'signed-jwt'}}),env)).status,502);
});
test('origine interne: aucune lecture ou modification anonyme',async()=>{
 const handle=makeHandler();
 const cfg={EDITOR_ORIGIN:origin,EDITOR_INTERNAL_ORIGIN:backend,ACCESS_ISSUER:'https://fake.cloudflareaccess.com',ACCESS_AUD:'test',ACCESS_DEDICATED_POLICY:'true'};
 assert.equal((await handle(new Request(backend),cfg)).status,403);
 assert.equal((await handle(new Request(backend+'/system/run',{method:'POST'}),cfg)).status,403);
});
