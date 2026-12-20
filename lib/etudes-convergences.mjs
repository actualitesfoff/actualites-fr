import { esc, isRelative } from './render.mjs';
import { officialURL } from './pages.mjs';
import { makePage } from './etudes-reglementaires.mjs';

export const CLUSTERS='analyses/achats-convergents-statistiques/';
export const CONCENTRATION='analyses/concentration-transactions-dirigeants/';
const DAY=86400000;
const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const iso=t=>new Date(t).toISOString().slice(0,10);
const monday=d=>iso(Date.parse(d)-((new Date(d).getUTCDay()+6)%7)*DAY);
const pct=(n,d)=>d?new Intl.NumberFormat('fr-FR',{style:'percent',maximumFractionDigits:1}).format(n/d):'n.d.';
const fmt=n=>new Intl.NumberFormat('fr-FR').format(n);
const td=x=>'<td>'+esc(String(x))+'</td>';
const table=(heads,rows)=>'<div class="tbl"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.join('')+'</tr>').join('')+'</tbody></table></div>';
const meter=(v,d)=>d?'<td><meter min="0" max="'+d+'" value="'+v+'" aria-label="'+esc(pct(v,d))+'"></meter> '+esc(pct(v,d))+'</td>':td('n.d.');
const cmp=(a,b)=>b.lines-a.lines||a.slug.localeCompare(b.slug);
const companyLink=c=>'<a href="/societe/'+encodeURIComponent(c.slug)+'/">'+esc(c.name)+'</a>';

// Fenêtre de 12 semaines civiles ; pas de mélange entre les déclarations AMF et SEC.
// Les groupes sont des couples société-semaine, non des événements indépendants ni des rendements.
export function convergenceStats(dir,nowIso){
 const end=nowIso.slice(0,10),current=monday(end),start=iso(Date.parse(current)-77*DAY);
 const seen=new Set(),weeks=new Map(),concentration=new Map();
 for(const c of dir.companies.values())for(const r of c.rows){
  if(!['sec','amf'].includes(r.source)||!r.id||!officialURL(r.url)||!date(r.date)||r.date<start||r.date>end||r.flags?.includes('date_posterieure')||!['achat','vente'].includes(r.direction))continue;
  if(r.source==='sec'&&!r.url.startsWith('https://www.sec.gov/'))continue;
  if(r.source==='amf'&&!r.url.startsWith('https://bdif.amf-france.org/'))continue;
  const id=r.source+':'+r.id;if(seen.has(id))continue;seen.add(id);
  const k=r.source+'|'+r.direction;
  if(!concentration.has(k))concentration.set(k,{source:r.source,direction:r.direction,total:0,companies:new Map()});
  const v=concentration.get(k);v.total++;
  const issuer=v.companies.get(c.key)||{name:c.name,slug:c.slug,lines:0};issuer.lines++;v.companies.set(c.key,issuer);
  if(r.direction!=='achat')continue;
  const wkey=r.source+'|'+monday(r.date);
  if(!weeks.has(wkey))weeks.set(wkey,{source:r.source,week:monday(r.date),companies:new Map(),excluded:0});
  const w=weeks.get(wkey),owner=r.owners?.[0];
  // Pas d'attribution individuelle d'un dépôt conjoint, de proches ou de personnes liées masquées.
  // CIK SEC obligatoire ; AMF, nom exact normalisé et circonscrit à l'émetteur.
  const p=owner&&r.owners.length===1&&!owner.personneMorale&&!isRelative(owner)&&dir.personOf?dir.people.get(dir.personOf(r,owner)):null;
  if(!p||p.personneMorale||(r.source==='sec'&&!p.cik)||!owner.name||r.planAuto||r.flags?.some(f=>['lie_plan','hors_marche'].includes(f))){w.excluded++;continue;}
  const buyer=r.source==='sec'?String(p.cik).replace(/^0+/,''):p.key;
  if(!buyer){w.excluded++;continue;}
  if(!w.companies.has(c.key))w.companies.set(c.key,{name:c.name,slug:c.slug,people:new Map(),lines:0,docs:new Set()});
  const entry=w.companies.get(c.key);entry.lines++;entry.docs.add(r.url);
  if(!entry.people.has(buyer))entry.people.set(buyer,new Set());
  entry.people.get(buyer).add(r.url);
 }
 const clusters=[...weeks.values()].sort((a,b)=>b.week.localeCompare(a.week)||a.source.localeCompare(b.source)).map(w=>{
  const groups=[...w.companies.values()].filter(c=>c.people.size>=2&&c.docs.size>=2).flatMap(c=>{
   const people=[...c.people.values()],first=people[0].values().next().value;
   let pair=null;
   for(const other of people.slice(1)){
    const distinct=[...other].find(url=>url!==first);
    if(distinct){pair=[first,distinct];break;}
    const alt=[...people[0]].find(url=>url!==first);
    if(alt){pair=[alt,first];break;}
   }
   return pair?[{...c,buyers:c.people.size,documents:c.docs.size,exampleURLs:pair}]:[];
  }).sort((a,b)=>b.buyers-a.buyers||cmp(a,b));
  return {week:w.week,source:w.source,companies:w.companies.size,groups:groups.length,atLeast3:groups.filter(c=>c.buyers>=3).length,excluded:w.excluded,examples:groups.slice(0,10)};
 });
 const concentrationRows=[...concentration.values()].sort((a,b)=>a.source.localeCompare(b.source)||a.direction.localeCompare(b.direction)).map(v=>{
  const ranking=[...v.companies.values()].sort(cmp);
  return {source:v.source,direction:v.direction,total:v.total,companies:ranking.length,top1:ranking[0].lines,top5:ranking.slice(0,5).reduce((s,c)=>s+c.lines,0),top10:ranking.slice(0,10).reduce((s,c)=>s+c.lines,0),leaders:ranking.slice(0,10)};
 });
 return {start,end,clusters,concentration:concentrationRows};
}

export function convergencePages(dir,nowIso){
 const {start,end,clusters,concentration}=convergenceStats(dir,nowIso);
 const results=clusters.length?table(['Semaine du','Source','Sociétés avec achats admissibles','Avec ≥ 2 déclarants','Avec ≥ 3','Part ≥ 2','Lignes d’achat écartées'],clusters.map(r=>[td(r.week),td(r.source.toUpperCase()),td(r.companies),td(r.groups),td(r.atLeast3),meter(r.groups,r.companies),td(r.excluded)])):'';
 const examples=clusters.filter(r=>r.groups).slice(0,2).map(r=>'<h3>'+esc(r.source.toUpperCase())+' : semaine du '+esc(r.week)+'</h3>'+table(['Société','Déclarants distincts','Lignes','Documents','Sources officielles'],r.examples.map(c=>['<td>'+companyLink(c)+'</td>',td(c.buyers),td(c.lines),td(c.documents),'<td>'+c.exampleURLs.map((url,i)=>'<a href="'+esc(url)+'">Document '+(i+1)+'</a>').join(' · ')+'</td>']))).join('');
 const paragraphs=['sec','amf'].map(s=>{
  const rs=clusters.filter(r=>r.source===s),n=rs.reduce((a,r)=>a+r.groups,0),d=rs.reduce((a,r)=>a+r.companies,0);
  return rs.length?'<p><strong>'+s.toUpperCase()+' : '+fmt(n)+' couples société-semaine avec achats convergents sur '+fmt(d)+' couples avec achats admissibles ('+pct(n,d)+').</strong></p>':'';
 }).join('');
 const cb=paragraphs+results+(examples?'<h2 class="h2">Exemples documentés récents</h2>'+examples:'')+'<h2 class="h2">Méthode et limites</h2><p>Une convergence exige au moins deux déclarants distincts et deux documents officiels pour une même société durant une même semaine civile. CIK à la SEC ; à l’AMF, noms distincts regroupés uniquement par société, sans preuve d’identité individuelle. Les dépôts conjoints, proches masqués, personnes liées mentionnées et achats automatiques ou hors marché signalés sont exclus de ce calcul. Les achats sont ceux classés comme tels par notre moteur. Un même émetteur peut contribuer à plusieurs semaines ; aucun lien personnel, coordination, indépendance de décision ou rendement n’est déduit. Semaines sans données absentes, dernière semaine potentiellement incomplète.</p><p><a href="/analyses/achats-groupes-inities-cluster-buying/">Guide et recherche sur les achats groupés</a> · <a href="/'+CONCENTRATION+'">Concentration des transactions</a>.</p>';
 const ctable=concentration.length?table(['Source','Sens','Lignes','Sociétés','Top 1','Top 5','Top 10','Part des 10 premières'],concentration.map(r=>[td(r.source.toUpperCase()),td(r.direction),td(r.total),td(r.companies),td(r.top1),td(r.top5),td(r.top10),meter(r.top10,r.total)])):'';
 const tops=concentration.map(r=>'<h3>'+r.source.toUpperCase()+' : '+esc(r.direction==='achat'?'achats':'cessions')+'</h3>'+table(['Société','Lignes','Part de la collecte'],r.leaders.map(c=>['<td>'+companyLink(c)+'</td>',td(c.lines),meter(c.lines,r.total)]))).join('');
 const db=ctable+(tops?'<h2 class="h2">Sociétés les plus représentées</h2>'+tops:'')+'<h2 class="h2">Méthode et limites</h2><p>Nombre de lignes distinctes classées achat ou vente par source et société, sur douze semaines civiles. Le classement repose sur les lignes et non les ordres ou montants ; une déclaration peut contenir plusieurs lignes. Les parts des dix premières sociétés utilisent le total des lignes du même sens et de la même source. S’il existe moins de dix sociétés, le groupe contient toutes les sociétés observées. Les résultats décrivent la collecte, pas la concentration du marché entier. Aucune comparaison de performance ni somme de devises.</p><p><a href="/'+CLUSTERS+'">Achats convergents : statistiques</a>.</p>';
 return {...makePage(CLUSTERS,'Achats convergents des dirigeants : statistiques SEC et AMF','Étude originale de la convergence documentaire des achats par société et semaine civile.',cb,clusters,['week','source','companies','groups','atLeast3','excluded'],start,end),
 ...makePage(CONCENTRATION,'Concentration des achats et ventes de dirigeants par société','Étude originale de la répartition des lignes d’achat et de cession déclarées, par source et émetteur.',db,concentration,['source','direction','total','companies','top1','top5','top10'],start,end)};
}
export function linkConvergenceStudies(files){
 for(const [path,label] of [[CLUSTERS,'Statistiques des achats convergents'],[CONCENTRATION,'Concentration des transactions par société']]){
  if(!files[path+'statistiques.csv'])continue;
  for(const p of ['analyses/index.html','barometre-declarations/index.html','barometre-hebdomadaire/index.html','analyses/achats-groupes-inities-cluster-buying/index.html'])if(files[p])files[p]=files[p].replace('</main>','<p><a href="/'+path+'">'+label+'</a></p></main>');
 }
}
