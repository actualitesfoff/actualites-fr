import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout } from '../lib/gabarit.mjs';
import { sitemaps } from '../lib/site.mjs';
import { buildPages } from '../lib/pages.mjs';
import { studyPage } from '../lib/etude-declarations.mjs';

test('URL canonique absolue et données structurées WebPage', () => {
  const html = layout({root:'../',title:'</script><script>test',description:'Description',canonicalPath:'societes/',body:''});
  assert.match(html, /rel="canonical" href="https:\/\/actualites.fr\/societes\//);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
  assert.equal(schema.url, 'https://actualites.fr/societes/');
  assert.equal(schema.name, '</script><script>test');
  assert.throws(()=>layout({root:'/',title:'a',description:'b',canonicalPath:'https://example.com/',body:''}));
});
test('Sitemap : URLs uniques, sans dates artificielles et sans 404', () => {
  const s = sitemaps(['societes/index.html','societes/index.html','404.html'], '2026-12-19');
  assert.equal((s['sitemap-site.xml'].match(/https:\/\/actualites.fr\/societes\//g)||[]).length,1);
  assert.doesNotMatch(s['sitemap-site.xml'], /lastmod|404/);
});
test('Maillage CIK : fixture fictive, homonyme non associé', () => {
  const rows = ['0000000123','0000000124'].map((cik,i)=>({id:'test'+i,source:'sec',date:'2026-12-12',filingDate:'2026-12-13',issuer:{name:'Example Inc',cik:'0000000200'},owners:[{name:'Example Person',cik,roles:['Directeur']}],code:'P',direction:'achat',shares:1,value:20,price:20,url:'https://www.sec.gov/Archives/test'+i}));
  const {dir,files} = buildPages({rows,portfolio:{companies:[]},billionaires:{},nowIso:'2026-12-19T10:00:00Z',linksConfig:{sec:{'Example Person':[{cik:'0000000123',emetteurCik:'0000000200'}]}},forbes:[{name:'Example Person',display:'Example Person',url:'https://actualites.fr/milliardaires/example-person/'}]});
  const match=dir.people.get('us:0000000123'), other=dir.people.get('us:0000000124');
  assert.ok(match.fortune); assert.equal(other.fortune,null);
  assert.match(files['dirigeant/'+match.slug+'/index.html'],/milliardaires\/example-person\//);
  assert.doesNotMatch(files['dirigeant/'+other.slug+'/index.html'],/milliardaires\/example-person\//);
  assert.match(studyPage(dir,'2026-12-19T10:00:00Z'), /<td>2<\/td><td>2<\/td><td>1<\/td>/);
  assert.equal(studyPage({companies:new Map()},'2026-12-19T10:00:00Z'),null);
});

test('Consentement : aucun appel Google avant acceptation, ni après refus initial, pas de double balise', async () => {
  const {runInNewContext} = await import('node:vm');
  const js = readFileSync(new URL('../site/assets/consentement.js',import.meta.url),'utf8');
  function simulate(saved, hostname='actualites.fr') {
    const buttons = Object.fromEntries(['[data-pref]','[data-yes]','[data-no]','[data-panel]'].map(k=>[k,{style:{},setAttribute(n,v){this[n]=v}}]));
    const container = {style:{},setAttribute(){},querySelector:k=>buttons[k],querySelectorAll:()=>[buttons['[data-yes]'],buttons['[data-no]']]};
    const scripts = [];
    const storage = {};
    let loaded = false;
    const context = {location:{hostname,reload(){}},localStorage:{getItem:()=>saved,setItem:(k,v)=>storage[k]=v},document:{
      getElementById:()=>null, querySelector:()=>scripts[0],createElement:tag=>tag==='section'?container:{},
      head:{append(s){scripts.push(s)}},body:{append(){loaded=true}},cookie:''},window:{}};
    runInNewContext(js,context);
    return {buttons,scripts,storage,loaded};
  }
  const fresh = simulate(null); assert.equal(fresh.scripts.length,0);
  assert.equal(fresh.buttons['[data-panel]'].hidden,false);
  assert.match(fresh.buttons['[data-panel]'].style.cssText,/position:fixed/);
  assert.equal(fresh.buttons['[data-pref]']['aria-expanded'],'true');
  fresh.buttons['[data-no]'].onclick(); assert.equal(fresh.scripts.length,0);
  assert.equal(fresh.buttons['[data-panel]'].hidden,true);
  assert.equal(fresh.buttons['[data-pref]']['aria-expanded'],'false');
  fresh.buttons['[data-pref]'].onclick(); assert.equal(fresh.buttons['[data-panel]'].hidden,false);
  fresh.buttons['[data-yes]'].onclick(); fresh.buttons['[data-yes]'].onclick();
  assert.equal(fresh.scripts.length,1); assert.match(fresh.scripts[0].src,/GTM-K8LLL94N/);
  assert.equal(simulate(JSON.stringify({choice:'no',at:Date.now()})).scripts.length,0);
  assert.equal(simulate(JSON.stringify({choice:'yes',at:Date.now()})).scripts.length,1);
  assert.equal(simulate(null,'actualites-fr.pages.dev').loaded,false);
});
