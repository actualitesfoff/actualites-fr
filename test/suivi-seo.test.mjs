import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditPublic, checkGoogle, locations } from '../lib/suivi-seo.mjs';
import { ALLOWED_HOSTS } from '../lib/net.mjs';

// Simulation hors ligne, aucune réponse Google réelle, aucun jeton de production.
const site = 'https://actualites.fr';
const index = site+'/sitemap.xml';
const plans = ['site','milliardaires','navigation'].map(x=>site+'/sitemap-'+x+'.xml');
const pages = ['/','/societes/','/dirigeants/','/analyses/','/declarations-sec/','/elus/'].map(x=>site+x);
const map = (urls,kind='url',root='urlset') => '<'+root+'>'+urls.map(url=>'<'+kind+'><loc>'+url+'</loc></'+kind+'>').join('')+'</'+root+'>';
const robots = readFileSync(new URL('../site/robots.txt',import.meta.url),'utf8');
const ok = path => ({path,lastDownloaded:'2026-12-19T13:00:00Z',errors:'0',warnings:'0'});
function mock({submitted=true, pending=false,broken=false,missing=false,invalid=false}={}) {
  const calls = [];
  const fetcher = async (url,options)=>{
    calls.push([url,options.method || 'GET']);
    assert.equal(options.redirect,'error');
    if (url.startsWith('https://www.googleapis.com/')) {
      assert.equal(options.headers.authorization,'Bearer test');
      if(options.method==='PUT') return new Response(null,{status:204});
      if(invalid) return Response.json({error:'denied'});
      if(url.includes('?sitemapIndex=')) return Response.json({sitemap:plans.slice(missing?1:0).map(ok)});
      return Response.json({sitemap:submitted?[{...ok(index),isPending:pending}]:[]});
    }
    assert.equal(options.headers.authorization,undefined);
    assert.match(options.headers['user-agent'],/^Actualites\.fr/);
    if(url.endsWith('robots.txt')) return new Response(robots);
    if(url===index) return new Response(map(plans,'sitemap','sitemapindex'));
    if(plans.includes(url)) return new Response(map(pages));
    return new Response('<link rel="canonical" href="'+url+'">',{headers:broken?{'x-robots-tag':'noindex'}:{}});
  };
  return {fetcher,calls};
}
test('Public : hôtes autorisés, robots, XML, six canoniques et refus de noindex', async()=>{
  for (const host of ['actualites.fr','www.googleapis.com']) assert.ok(ALLOWED_HOSTS.has(host));
  assert.equal((await auditPublic(mock().fetcher)).length,4);
  await assert.rejects(auditPublic(mock({broken:true}).fetcher),/interdite/);
  for(const s of [map([]),map([site,site]),map([site+'/',site+'/']),map(['https://actualites.fr.example.org/']),'<html/>','<!DOCTYPE x><urlset/>']) assert.throws(()=>locations(s));
});
test('Google : lecture de l’index et des enfants, aucune resoumission',async()=>{
  const {fetcher,calls}=mock();
  const result=await checkGoogle({token:'test',fetcher,submit:true});
  assert.equal(result.problems,0);
  assert.equal(result.lines.length,4);
  assert.equal(calls.length,2);
  assert.ok(calls[1][0].endsWith('?sitemapIndex='+encodeURIComponent(index)));
  assert.ok(calls.every(([,method])=>method==='GET'));
});
test('Google : un sous-plan manquant ou un traitement en attente est signalé',async()=>{
  for (const settings of [{pending:true},{missing:true},{submitted:false}]) {
    const {fetcher,calls}=mock(settings);
    assert.equal((await checkGoogle({token:'test',fetcher})).problems,1);
    assert.ok(calls.every(([,method])=>method==='GET'));
  }
});
test('Soumission explicite : un seul PUT, uniquement pour un index absent et public valide',async()=>{
  const {fetcher,calls}=mock({submitted:false});
  await checkGoogle({token:'test',fetcher,submit:true});
  assert.deepEqual(calls.filter(([,method])=>method==='PUT'),[['https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Aactualites.fr/sitemaps/'+encodeURIComponent(index),'PUT']]);
  for(const settings of [{invalid:true},{submitted:false,broken:true}]) {
    const bad=mock(settings);
    await assert.rejects(checkGoogle({token:'test',fetcher:bad.fetcher,submit:true}));
    assert.ok(!bad.calls.some(([,method])=>method==='PUT'));
  }
  await assert.rejects(checkGoogle({token:'',fetcher}),/absent/);
});
test('Défi Cloudflare : le diagnostic identifie le refus et aucune soumission ne part',async()=>{
  const {fetcher,calls}=mock({submitted:false});
  const challenged=(url,options)=>url===index ? new Response('',{status:403,headers:{'cf-mitigated':'challenge'}}) : fetcher(url,options);
  await assert.rejects(checkGoogle({token:'test',fetcher:challenged,submit:true}),/403.*défi Cloudflare/);
  assert.ok(calls.every(([,method])=>method==='GET'));
});
