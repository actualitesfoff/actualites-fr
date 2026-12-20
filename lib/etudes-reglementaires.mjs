import { layout } from './gabarit.mjs';
import { esc } from './render.mjs';
import { officialURL } from './pages.mjs';
import { businessDaysBetween } from './amf.mjs';

const HOST='https://actualites.fr';
const DAY=86400000;
export const PLAN_PATH='analyses/ventes-programmees-statistiques/';
export const DELAI_PATH='analyses/delais-amf-statistiques/';
const valid=d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
const iso=t=>new Date(t).toISOString().slice(0,10);
const pct=(n,d)=>d?new Intl.NumberFormat('fr-FR',{style:'percent',maximumFractionDigits:1}).format(n/d):'n.d.';
const format=n=>new Intl.NumberFormat('fr-FR').format(n);

export function regulatoryStats(dir,nowIso){
 const end=nowIso.slice(0,10),start=iso(Date.parse(end)-179*DAY);
 const plans=new Map(),delais=new Map(),seen=new Set();
 const create=(map,k,fields)=>{if(!map.has(k))map.set(k,{month:k,total:0,docs:new Set(),...fields});return map.get(k);};
 for(const c of dir.companies.values())for(const r of c.rows){
  if(!['sec','amf'].includes(r.source)||!r.id||!officialURL(r.url)||!valid(r.date)||r.date<start||r.date>end||r.flags?.includes('date_posterieure'))continue;
  if(r.source==='sec'&&!r.url.startsWith('https://www.sec.gov/'))continue;
  if(r.source==='amf'&&!r.url.startsWith('https://bdif.amf-france.org/'))continue;
  const key=r.source+':'+r.id;if(seen.has(key))continue;seen.add(key);
  const k=r.date.slice(0,7);
  if(r.source==='sec'&&r.direction==='vente'){
   const b=create(plans,k,{note:0,document:0,nonSignale:0});b.total++;b.docs.add(r.url);
   if(r.plan10b5_1==='note')b.note++;
   else if(r.plan10b5_1==='document')b.document++;
   else b.nonSignale++;
  }
  if(r.source==='amf'){
   const b=create(delais,k,{court:0,moyen:0,long:0,tresLong:0,inconnu:0});b.total++;b.docs.add(r.url);
   const d=valid(r.receptionDate)&&r.receptionDate>=r.date&&r.receptionDate<=end?businessDaysBetween(r.date,r.receptionDate):null;
   if(d===null)b.inconnu++;
   else if(d<=3)b.court++;
   else if(d<=10)b.moyen++;
   else if(d<=30)b.long++;
   else b.tresLong++;
  }
 }
 const finish=m=>[...m.values()].sort((a,b)=>a.month.localeCompare(b.month)).map(b=>({...b,docs:b.docs.size}));
 return {start,end,plans:finish(plans),delais:finish(delais)};
}
const sum=(rows,keys)=>Object.fromEntries(keys.map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]));
const cell=v=>'<td>'+esc(String(v))+'</td>';
const meter=(v,d)=>d?'<meter min="0" max="'+d+'" value="'+v+'" aria-label="'+esc(pct(v,d))+'"></meter> '+esc(pct(v,d)):'n.d.';
const table=(heads,rows)=>'<div class="tbl"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.join('')+'</tr>').join('')+'</tbody></table></div>';
const csv=(rows,keys)=>keys.join(',')+'\n'+rows.map(r=>keys.map(k=>r[k]).join(',')).join('\n')+'\n';

export function makePage(path,title,description,body,rows,keys,from,to){
 const fullBody='<h1>'+esc(title)+'</h1><p class="lead">'+esc(description)+'</p><p>Fenêtre étudiée : du '+from+' au '+to+' inclus. Périodes aux extrémités et collecte potentiellement incomplètes.</p>'+body+
 (rows.length?'<p><a href="/'+path+'statistiques.csv" download>Télécharger les statistiques agrégées (CSV)</a></p>':'<p>Aucune ligne admissible dans la fenêtre ; aucun résultat publié.</p>')+
 '<p><a href="/barometre-declarations/">Baromètre mensuel et trimestriel</a> · <a href="/barometre-hebdomadaire/">Baromètre hebdomadaire</a> · <a href="/methode/">Méthode</a> · <a href="/sources/">Sources et réutilisation</a> · <a href="/corrections/">Corrections</a>.</p>';
 let html=layout({root:'../../',canonicalPath:path,title:title+' | Actualites.fr',description,noindex:!rows.length,body:fullBody});
 if(rows.length){
  const data={'@context':'https://schema.org','@type':'Dataset','@id':HOST+'/'+path+'#dataset',name:title,description,url:HOST+'/'+path,creator:{'@type':'Organization',name:'DeepSci Labs LLC',url:HOST+'/a-propos/'},temporalCoverage:from+'/'+to,isAccessibleForFree:true,usageInfo:HOST+'/sources/',distribution:{'@type':'DataDownload',encodingFormat:'text/csv',contentUrl:HOST+'/'+path+'statistiques.csv'}};
  html=html.replace('</head>','<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script></head>');
 }
 return {[path+'index.html']:html,...(rows.length?{[path+'statistiques.csv']:csv(rows,keys)}:{})};
}

export function regulatoryPages(dir,nowIso){
 const {start,end,plans,delais}=regulatoryStats(dir,nowIso);
 const pa=sum(plans,['total','note','document','nonSignale']);
 const flagged=pa.note+pa.document;
 const pb=(plans.length?'<p><strong>'+format(flagged)+' '+(flagged===1?'ligne de cession':'lignes de cession')+' sur '+format(pa.total)+' ('+pct(flagged,pa.total)+') '+(flagged===1?'présente':'présentent')+' une mention 10b5-1 détectée dans les déclarations SEC lues par Actualites.fr.</strong> '+format(pa.note)+' en note de transaction, '+format(pa.document)+' au niveau du document. '+format(pa.nonSignale)+' sans mention détectée.</p>'+table(['Mois','Lignes de cession','Mention en note','Mention document','Non détectée','Part signalée','Documents'],plans.map(r=>[cell(r.month),cell(r.total),cell(r.note),cell(r.document),cell(r.nonSignale),'<td>'+meter(r.note+r.document,r.total)+'</td>',cell(r.docs)])):'')+
 '<h2 class="h2">Méthode et limites</h2><p>Les lignes distinctes classées en cession dans les formulaires lus sont comptées par mois d’opération. Une note de transaction prime sur une mention au niveau du document. L’absence de mention détectée ne signifie pas absence de plan. Une mention au niveau du document peut ne pas qualifier chaque ligne. Les résultats décrivent la collecte, sans estimation du marché entier, des motivations ou de la performance.</p><p><a href="/analyses/plans-10b5-1-formulaire-144-sec/">Guide de lecture 10b5-1 et formulaire 144</a> · <a href="https://www.sec.gov/about/forms/form4.pdf">Formulaire 4 et instructions SEC</a>.</p>';
 const da=sum(delais,['total','court','moyen','long','tresLong','inconnu']);
 const known=da.total-da.inconnu,over=da.moyen+da.long+da.tresLong;
 const db=(delais.length?'<p><strong>'+format(over)+' '+(over===1?'ligne':'lignes')+' sur '+format(known)+' à intervalle mesurable ('+pct(over,known)+') '+(over===1?'présente':'présentent')+' plus de trois jours du lundi au vendredi entre opération et réception dans les déclarations AMF consultées.</strong> '+format(da.inconnu)+' lignes à intervalle indisponible sont exclues de ce pourcentage. Les jours fériés ne sont pas déduits.</p>'+table(['Mois','Lignes','0 à 3 j','4 à 10 j','11 à 30 j','Plus de 30 j','Inconnu','Part > 3 j (connus)','Documents'],delais.map(r=>[cell(r.month),cell(r.total),cell(r.court),cell(r.moyen),cell(r.long),cell(r.tresLong),cell(r.inconnu),'<td>'+meter(r.moyen+r.long+r.tresLong,r.total-r.inconnu)+'</td>',cell(r.docs)])):'')+
 '<h2 class="h2">Méthode et limites</h2><p>Comptage des jours du lundi au vendredi après la date d’opération jusqu’à la date de réception AMF incluse, sans déduire les jours fériés. Les dates absentes, invalides, inversées ou futures donnent un intervalle inconnu. Les mois reposent sur la date d’opération ; plusieurs lignes peuvent appartenir à un même document. Ce calcul indicatif ne détermine pas une irrégularité : corrections, particularités calendaires et contexte des déclarations peuvent modifier l’interprétation. Aucune société ni personne n’est classée selon une infraction supposée.</p><p><a href="/analyses/declarations-tardives-amf-sec/">Guide de lecture des délais réglementaires</a> · <a href="https://bdif.amf-france.org/fr">Base des décisions et informations financières AMF</a>.</p>';
 return {...makePage(PLAN_PATH,'Ventes programmées 10b5-1 : statistiques des déclarations SEC','Étude originale de la fréquence des mentions 10b5-1 dans les lignes de cession de la collecte SEC.',pb,plans,['month','total','note','document','nonSignale','docs'],start,end),
 ...makePage(DELAI_PATH,'Délais des déclarations AMF : étude des intervalles de réception','Étude originale de la distribution des intervalles entre opérations déclarées et réception AMF.',db,delais,['month','total','court','moyen','long','tresLong','inconnu','docs'],start,end)};
}

export function linkRegulatoryStudies(files){
 for(const [path,label,guide] of [[PLAN_PATH,'Étude statistique des mentions 10b5-1','analyses/plans-10b5-1-formulaire-144-sec/index.html'],[DELAI_PATH,'Étude statistique des délais AMF','analyses/declarations-tardives-amf-sec/index.html']]){
  if(!files[path+'statistiques.csv'])continue;
  for(const p of ['analyses/index.html','barometre-declarations/index.html','barometre-hebdomadaire/index.html',guide])if(files[p])files[p]=files[p].replace('</main>','<p><a href="/'+path+'">'+label+'</a></p></main>');
 }
}

