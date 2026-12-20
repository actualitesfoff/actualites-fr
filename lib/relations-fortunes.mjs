import { esc } from './render.mjs';
import { layout } from './gabarit.mjs';

const cik = v => /^\d{1,10}$/.test(String(v||'')) && Number(v)>0 ? String(v).padStart(10,'0') : null;
const date = d => typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
const indexable = html => typeof html==='string' && !/<meta name="robots" content="noindex/i.test(html);
const path = (kind,x) => `${kind}/${x.slug}/index.html`;
const href = (kind,x) => `/${kind}/${encodeURIComponent(x.slug)}/`;
const link = (url,name) => `<a href="${esc(url)}">${esc(name)}</a>`;
const secURL = id => 'https://www.sec.gov/cgi-bin/own-disp?action=getissuer&CIK='+id;
const registryURL = '/relations-fortunes/';

// On réutilise le registre SEC existant, non les similarités de noms ni les liens familiaux.
export function fortuneRelations(forbes,config) {
  if(!date(config?.verifieLe))return [];
  const names=new Map(forbes.map(f=>[f.name,f]));
  const candidates=[], identities=new Map();
  for(const [name,entries] of Object.entries(config.sec||{})){
    const fortune=names.get(name);
    if(!fortune || !/^https:\/\/actualites\.fr\/milliardaires\/[a-z0-9-]+\/$/.test(fortune.url||''))continue;
    for(const entry of entries){
      const person=cik(entry.cik),issuer=cik(entry.emetteurCik);
      if(!person||!issuer||!date(entry.derniereDeclaration)||entry.derniereDeclaration>config.verifieLe||!entry.emetteur)continue;
      if(!identities.has(person))identities.set(person,new Set());
      identities.get(person).add(name);
      candidates.push({fortune,person,issuer,issuerName:entry.emetteur,last:entry.derniereDeclaration,role:entry.relation||'',checked:config.verifieLe,source:secURL(issuer)});
    }
  }
  const byPair=new Map();
  for(const r of candidates){
    if(identities.get(r.person).size!==1)continue;
    const key=r.person+':'+r.issuer;
    const previous=byPair.get(key);
    if(!previous||r.last>previous.last)byPair.set(key,r);
  }
  return [...byPair.values()].sort((a,b)=>a.fortune.display.localeCompare(b.fortune.display,'fr')||a.issuerName.localeCompare(b.issuerName,'fr'));
}

// Identité CIK unique : une collision n'est jamais résolue par un nom ou un premier résultat arbitraire.
function uniqueIndex(items,get){
 const map=new Map();for(const x of items){const k=cik(get(x));if(!k)continue;map.set(k,map.has(k)?null:x);}return map;
}
export function addFortuneRelations(files,dir,forbes,config){
 const rows=fortuneRelations(forbes,config);if(!rows.length)return;
 const companies=uniqueIndex([...dir.companies.values()].filter(c=>c.source==='sec'),c=>c.ids?.cik);
 const people=uniqueIndex([...dir.people.values()],p=>p.cik);
 const eligible=(kind,x)=>x&&indexable(files[path(kind,x)]);
 const companyLink=r=>{const c=companies.get(r.issuer);return eligible('societe',c)?link(href('societe',c),c.name):esc(r.issuerName);};
 const personLink=r=>{const p=people.get(r.person);return eligible('dirigeant',p)?' · '+link(href('dirigeant',p),'Déclarations du déclarant'):'';};
 const evidence=r=>'Dernière déclaration relevée : '+esc(r.last)+' ; '+(r.role?'relation indiquée : '+esc(r.role)+' ; ':'')+'CIK '+r.person+' / '+r.issuer+' ; '+link(r.source,'Registre SEC');
 const description='Rapprochements du classement Forbes 2026 avec les identifiants SEC relevés le '+rows[0].checked+'. Les relations et dernières dates sont celles du référentiel à cette date, pas une preuve de mandat, de participation ou de détention actuelle. Un émetteur peut être sans rapport avec la fortune principale. Les règles familiales AMF ne sont pas dans ce registre individuel.';
 const body='<h1>Relations documentées entre grandes fortunes et sociétés cotées</h1><p class="lead">'+esc(description)+'</p><p>'+rows.length+' couples déclarant–émetteur distincts pour '+new Set(rows.map(r=>r.person)).size+' identifiants de déclarants. Les fonctions sont conservées dans le libellé relevé, sans traduction interprétative.</p><div class="tbl"><table><thead><tr><th>Fortune / déclarant</th><th>Société déclarée</th><th>Preuve et période</th></tr></thead><tbody>'+rows.map(r=>'<tr><td data-l="Fortune">'+link(r.fortune.url,r.fortune.display)+personLink(r)+'</td><td data-l="Société">'+companyLink(r)+'</td><td data-l="Preuve">'+evidence(r)+'</td></tr>').join('')+'</tbody></table></div><p>'+link('/milliardaires/','Classement et opérations déclarées')+' · '+link('/sources/','Sources')+' · '+link('/corrections/','Corrections')+'.</p>';
 files['relations-fortunes/index.html']=layout({root:'../',canonicalPath:'relations-fortunes/',title:'Grande fortune et société cotée : relations documentées SEC',description:'Registre des relations historiques entre grandes fortunes et émetteurs, rapprochées par identifiants SEC, avec sources et dates.',body});
 for(const [kind,map] of [['societe',companies],['dirigeant',people]]){
   const grouped=new Map();for(const r of rows){const key=kind==='societe'?r.issuer:r.person;if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(r);}
   for(const [key,related] of grouped){const entity=map.get(key);if(!eligible(kind,entity))continue;
     const section='<section><h2 class="h2">Rapprochements documentés avec les grandes fortunes</h2><p>Référentiel SEC relevé le '+rows[0].checked+'. Relations historiques, sans déduction de détention ou de mandat actuel.</p><ul>'+related.map(r=>'<li>'+link(r.fortune.url,r.fortune.display)+(kind==='societe'?personLink(r):' · '+companyLink(r))+' ; '+evidence(r)+'</li>').join('')+'</ul><p>'+link(registryURL,'Consulter le registre des relations documentées')+'</p></section>';
     const p=path(kind,entity);files[p]=files[p].replace('</main>',section+'</main>');
   }
 }
 for(const p of ['llms.txt','llms-full.txt'])if(typeof files[p]==='string')files[p]+='\n- [Relations documentées entre grandes fortunes et émetteurs SEC](https://actualites.fr/relations-fortunes/)\n';
 for(const p of ['milliardaires/index.html','societes/index.html','dirigeants/index.html'])if(indexable(files[p]))files[p]=files[p].replace('</main>','<p>'+link(registryURL,'Relations documentées entre grandes fortunes et émetteurs SEC')+'</p></main>');
}
