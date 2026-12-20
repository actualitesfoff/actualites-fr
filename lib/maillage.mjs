import { layout } from './gabarit.mjs';
import { esc } from './render.mjs';

const origin='https://actualites.fr';
const families=[['societes','societe','companies','Sociétés'],['dirigeants','dirigeant','people','Déclarants']];
const indexable=h=>typeof h==='string'&&!/<meta name="robots" content="noindex/i.test(h);
const page=(kind,slug)=>kind+'/'+slug+'/index.html';
const href=(kind,slug)=>'/'+kind+'/'+encodeURIComponent(slug)+'/';
export const initial=name=>String(name||'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().match(/^[a-z]/)?.[0]||'0-9';
const display=k=>k==='0-9'?'Autres':k.toUpperCase();
const byName=(a,b)=>a.name.localeCompare(b.name,'fr',{sensitivity:'base'})||a.slug.localeCompare(b.slug);

export function addDirectoryLinks(files,dir){
 for(const [hub,kind,key,label] of families){
  const groups=new Map();
  for(const x of dir[key].values()){
   if(!indexable(files[page(kind,x.slug)]))continue;
   const letter=initial(x.name);
   if(!groups.has(letter))groups.set(letter,[]);
   groups.get(letter).push(x);
  }
  const letters=[...groups.keys()].sort();
  if(!letters.length)continue;
  const nav='<nav aria-label="Annuaire alphabétique"><p><strong>Par nom :</strong> '+letters.map(k=>'<a href="/'+hub+'/'+k+'/">'+display(k)+'</a>').join(' · ')+'</p></nav>';
  files[hub+'/index.html']=files[hub+'/index.html'].replace('</h1>','</h1>'+nav);
  for(const [letter,items] of groups){
   const path=hub+'/'+letter+'/',name=display(letter);
   const list=items.sort(byName).map(x=>{
    const refs=kind==='dirigeant'?[...x.companies].map(k=>dir.companies.get(k)).filter(c=>c&&indexable(files[page('societe',c.slug)])):null;
    const detail=refs?.length?' · '+refs.slice(0,4).map(c=>'<a href="'+href('societe',c.slug)+'">'+esc(c.name)+'</a>').join(', '):kind==='societe'?' · '+(x.source==='amf'?'AMF':'SEC'):'';
    return '<li><a href="'+href(kind,x.slug)+'">'+esc(x.name)+'</a>'+detail+'</li>';
   }).join('');
   files[path+'index.html']=layout({root:'../../',canonicalPath:path,title:label+' : annuaire '+name+' | Actualites.fr',description:'Annuaire alphabétique '+label.toLowerCase()+' : '+name+'. Fiches issues des déclarations réglementaires consultées.',noindex:items.length<5,body:'<p class="crumbs small"><a href="/'+hub+'/">'+label+'</a></p><h1>'+label+' : '+name+'</h1>'+nav+'<p>'+items.length+' fiches documentées dans cet annuaire.</p><ul class="people">'+list+'</ul><p><a href="/'+hub+'/">Voir l’annuaire complet</a> · <a href="/methode/">Méthode</a>.</p>'});
   for(const x of items){
    const p=page(kind,x.slug);
    files[p]=files[p].replace('</main>','<p><a href="/'+path+'">'+label+' : autres fiches de l’annuaire '+name+'</a></p></main>');
   }
  }
 }
 // Relations strictement issues des sociétés communes déjà documentées, sans supposer de mandat simultané.
 for(const p of dir.people.values()){
  const path=page('dirigeant',p.slug);
  if(!indexable(files[path]))continue;
  const blocks=[];
  for(const k of [...p.companies].slice(0,5)){
   const c=dir.companies.get(k);if(!c||!indexable(files[page('societe',c.slug)]))continue;
   const others=[...c.people].filter(key=>key!==p.key).map(key=>dir.people.get(key)).filter(x=>x&&indexable(files[page('dirigeant',x.slug)])).sort(byName).slice(0,6);
   if(others.length)blocks.push('<li><a href="'+href('societe',c.slug)+'">'+esc(c.name)+'</a> : '+others.map(x=>'<a href="'+href('dirigeant',x.slug)+'">'+esc(x.name)+'</a>').join(', ')+'</li>');
  }
  if(blocks.length)files[path]=files[path].replace('</main>','<h2 class="h2">Autres déclarants de sociétés communes</h2><p>Personnes citées dans des documents de ces mêmes sociétés ; les dates et fonctions peuvent différer.</p><ul>'+blocks.join('')+'</ul></main>');
 }
}

// Audit des liens HTML statiques : les fiches indexables doivent être atteignables depuis leur annuaire.
// Le graphe ne suit pas les ressources externes ou dynamiques ni les liens vers l'ancien site.
export function auditDirectoryLinks(files){
 const indexed=Object.keys(files).filter(p=>/^(societe|dirigeant)\/[^/]+\/index\.html$/.test(p)&&indexable(files[p]));
 const queue=['societes/index.html','dirigeants/index.html'],seen=new Set(queue);
 const resolved=(from,raw)=>{
  try{
   const u=new URL(raw.replace(/&amp;/g,'&'),origin+'/'+from);
   if(u.origin!==origin)return null;
   const p=decodeURIComponent(u.pathname).slice(1);
   return p.endsWith('/')?p+'index.html':p.endsWith('.html')?p:p+'/index.html';
  }catch{return null;}
 };
 for(let i=0;i<queue.length;i++){
  const from=queue[i],html=files[from]||'';
  for(const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)){
   const dest=resolved(from,m[1]);
   if(dest&&files[dest]&&!seen.has(dest)){seen.add(dest);queue.push(dest);}
  }
 }
 return {indexables:indexed.length,atteignables:indexed.filter(p=>seen.has(p)).length,orphelines:indexed.filter(p=>!seen.has(p))};
}
