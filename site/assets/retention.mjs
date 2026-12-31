const $=id=>document.getElementById(id);
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const link=(url,name)=>{const a=node('a',name);a.href=url;return a;};
const safeUrl=u=>typeof u==='string'&&/^\/(?:societe|dirigeant)\/[a-z0-9-]+\/$|^\/milliardaires\/#m-[a-z0-9-]+$/.test(u);
const official=u=>typeof u==='string'&&/^https:\/\/(?:www\.sec\.gov|bdif\.amf-france\.org)\//.test(u);
const key='actualites-veille-v1';
async function init(){
 const response=await fetch('/retention/donnees.json',{credentials:'same-origin'});if(!response.ok)throw Error('Données indisponibles');
 const data=await response.json(), entries=data.entries.filter(e=>safeUrl(e.url)), byId=new Map(entries.map(e=>[e.id,e]));
 const a=$('retention-a'),b=$('retention-b'),q=$('retention-q'),results=$('retention-results'),compare=$('retention-comparison'),alerts=$('retention-alerts'),save=$('retention-save');
 const find=term=>entries.filter(e=>normalize([e.name,...e.aliases].join(' ')).includes(normalize(term))).sort((x,y)=>Number(normalize(y.name).startsWith(normalize(term)))-Number(normalize(x.name).startsWith(normalize(term)))||x.name.localeCompare(y.name,'fr'));
 function option(s,e){if(![...s.options].some(o=>o.value===e.id)){const opt=node('option',e.name+' ('+e.kind+')');opt.value=e.id;s.append(opt);}}
 for(const e of entries.sort((x,y)=>x.name.localeCompare(y.name,'fr')).slice(0,100))for(const s of [a,b])option(s,e);
 q.addEventListener('input',()=>{results.replaceChildren();if(q.value.trim().length<2)return;for(const e of find(q.value).slice(0,8)){const li=node('li');li.append(link(e.url,e.name+' · '+e.kind));const btn=node('button','Comparer');btn.type='button';btn.addEventListener('click',()=>{const target=a.value?b:a;option(target,e);target.value=e.id;draw();$('retention-compare').scrollIntoView();});li.append(' ',btn);results.append(li);}if(!results.children.length)results.append(node('li','Aucun dossier correspondant.'));});
 function details(e){
  const card=node('div');card.append(link(e.url,e.name));
  if(e.kind==='fortune'){card.append(node('p','Estimation Forbes : '+new Intl.NumberFormat('fr-FR').format(e.worth)+' Md USD, 1er mars 2026'));return card;}
  for(const kind of ['achat','vente']){const rows=e.ops.filter(r=>r.kind===kind);card.append(node('p',kind+' : '+rows.length+' dépôt(s) admissible(s)'));}
  for(const cur of ['EUR','USD']){const range=e.ops.filter(r=>r.currency===cur);if(!range.length)continue;for(const kind of ['achat','vente']){const selected=range.filter(r=>r.kind===kind);if(!selected.length)continue;const amount=selected.reduce((sum,r)=>sum+r.amount,0);const line=node('p',kind+' : '+new Intl.NumberFormat('fr-FR',{style:'currency',currency:cur,maximumFractionDigits:0}).format(amount));const meter=node('meter');meter.min=0;meter.max=Math.max(1,...[a,b].map(s=>byId.get(s.value)?.ops.filter(r=>r.currency===cur&&r.kind===kind).reduce((sum,r)=>sum+r.amount,0)||0));meter.value=amount;meter.setAttribute('aria-label',kind+' '+cur);line.append(' ',meter);card.append(line);}}
  if(!e.ops.length)card.append(node('p','Aucun dépôt admissible sur la fenêtre ; couverture non exhaustive.'));
  return card;
 }
 function draw(){compare.replaceChildren();const x=byId.get(a.value),y=byId.get(b.value);save.disabled=!x||x.kind==='fortune';if(x)compare.append(details(x));if(y&&x?.id!==y.id)compare.append(details(y));if(x&&y&&x.kind!==y.kind)compare.append(node('p','Types différents : montants de transactions et estimations de fortune non comparables.'));}
 a.addEventListener('change',draw);b.addEventListener('change',draw);
 function read(){try{const x=JSON.parse(localStorage.getItem(key));return Array.isArray(x)?x.filter(v=>typeof v.id==='string'&&typeof v.since==='string').slice(0,10):[];}catch{return [];}}
 function write(list){try{localStorage.setItem(key,JSON.stringify(list));return true;}catch{return false;}}
 function renderWatch(){alerts.replaceChildren();const list=read();for(const item of list){const e=byId.get(item.id);if(!e)continue;const div=node('div');div.append(link(e.url,e.name));const remove=node('button','Retirer');remove.type='button';remove.onclick=()=>{if(write(read().filter(o=>o.id!==item.id)))renderWatch();};div.append(' ',remove);const rows=e.ops.filter(r=>r.date>=item.since && !(Array.isArray(item.known)&&item.known.includes(r.id)));if(!rows.length)div.append(node('p','Aucun nouveau dépôt admissible dans la fenêtre de sept jours.'));for(const r of rows.slice(0,10)){const p=node('p',r.date+' · '+r.kind+' · '+r.formatted+' ');if(official(r.official))p.append(link(r.official,r.source));div.append(p);}alerts.append(div);}if(!list.length)alerts.append(node('p','Aucun dossier suivi.'));}
 save.onclick=()=>{const e=byId.get(a.value),list=read();if(!e||e.kind==='fortune')return;if(list.some(x=>x.id===e.id))return;if(list.length>=10){alerts.prepend(node('p','Limite : dix dossiers.'));return;}if(write([...list,{id:e.id,since:data.end,known:e.ops.map(r=>r.id)}]))renderWatch();else alerts.prepend(node('p','Enregistrement local indisponible.'));};
 $('retention-clear').onclick=()=>{try{localStorage.removeItem(key);renderWatch();}catch{}};
 renderWatch();
}
if($('retention-search'))init().catch(()=>{$('retention-results').textContent='Recherche instantanée indisponible. La recherche complète reste accessible.';});
