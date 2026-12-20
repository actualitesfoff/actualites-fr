import { layout } from './gabarit.mjs';
import { esc } from './render.mjs';
import { officialURL } from './pages.mjs';

const DAY=86400000;
const validDate=d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
const iso=d=>new Date(d).toISOString().slice(0,10);
const monday=d=>{const t=Date.parse(d);return iso(t-((new Date(t).getUTCDay()+6)%7)*DAY);};
const path='barometre-hebdomadaire/';

// Fenêtres calendaires UTC du lundi au dimanche, 12 semaines civiles dont la semaine en cours.
// Pas de zéros imputés aux semaines où aucun document n'a été lu.
export function weeklyStats(dir,nowIso){
 const end=nowIso.slice(0,10),current=monday(end),start=iso(Date.parse(current)-77*DAY);
 const seen=new Set(),weeks=new Map();
 for(const c of dir.companies.values())for(const r of c.rows){
  if(!['sec','amf'].includes(r.source)||!r.id||!officialURL(r.url)||!validDate(r.date)||r.date<start||r.date>end||r.flags?.includes('date_posterieure'))continue;
  const id=r.source+':'+r.id;if(seen.has(id))continue;seen.add(id);
  const from=monday(r.date),key=from+'|'+r.source;
  if(!weeks.has(key))weeks.set(key,{from,to:iso(Date.parse(from)+6*DAY),source:r.source,lines:0,buys:0,sales:0,other:0,docs:new Set(),companies:new Map()});
  const w=weeks.get(key);w.lines++;w.docs.add(r.url);
  const count=w.companies.get(c.key)||{name:c.name,slug:c.slug,lines:0,buys:0,sales:0};
  count.lines++;
  if(r.direction==='achat'){w.buys++;count.buys++;}
  else if(r.direction==='vente'){w.sales++;count.sales++;}
  else w.other++;
  w.companies.set(c.key,count);
 }
 return [...weeks.values()].sort((a,b)=>b.from.localeCompare(a.from)||a.source.localeCompare(b.source)).map(w=>({...w,docs:w.docs.size,companies:w.companies.size,leaders:[...w.companies.values()].sort((a,b)=>b.lines-a.lines||a.slug.localeCompare(b.slug)).slice(0,10),partial:w.from===current}));
}

export function weeklyPage(dir,nowIso){
 const rows=weeklyStats(dir,nowIso),latest=rows[0]?.from;
 const table=rows.length?'<div class="tbl"><table><thead><tr><th>Semaine (lundi)</th><th>Source</th><th>Lignes</th><th>Achats</th><th>Ventes</th><th>Autres</th><th>Documents</th><th>Sociétés</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+[r.from+(r.partial?' (en cours)':''),r.source.toUpperCase(),r.lines,r.buys,r.sales,r.other,r.docs,r.companies].map(v=>'<td>'+esc(String(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>Aucune ligne admissible dans la fenêtre consultée.</p>';
 const tops=rows.filter(r=>r.from===latest).map(r=>'<h3>'+esc(r.source.toUpperCase())+' : sociétés les plus représentées dans les déclarations de la semaine du '+esc(r.from)+'</h3><div class="tbl"><table><thead><tr><th>Société</th><th>Lignes</th><th>Achats</th><th>Ventes</th></tr></thead><tbody>'+r.leaders.map(c=>'<tr><td><a href="/societe/'+encodeURIComponent(c.slug)+'/">'+esc(c.name)+'</a></td><td>'+c.lines+'</td><td>'+c.buys+'</td><td>'+c.sales+'</td></tr>').join('')+'</tbody></table></div>').join('');
 const body='<h1>Baromètre hebdomadaire des achats et ventes des dirigeants</h1><p class="lead">Déclarations SEC et AMF consultées par Actualites.fr au '+esc(nowIso.slice(0,10))+'. Les douze dernières semaines civiles sont comparées par nombre de lignes documentées, sans extrapolation.</p>'+table+tops+'<h2 class="h2">Méthode et limites</h2><p>Une ligne est identifiée par sa source et son identifiant ; les documents officiels sont comptés par URL distincte. La date utilisée est celle de l’opération déclarée, pas le dépôt. Les sociétés sont classées par nombre de lignes, pas par montant ni performance. Les semaines sans données ne sont pas représentées et les semaines passées peuvent rester incomplètes ; des déclarations peuvent arriver après la période étudiée. Aucun signal d’investissement.</p><p><a href="/barometre-declarations/">Statistiques mensuelles et trimestrielles</a> · <a href="/methode/">Méthode</a> · <a href="/sources/">Sources</a> · <a href="/operations-exceptionnelles.xml">Flux des opérations exceptionnelles</a>.</p>';
 return layout({root:'../',canonicalPath:path,title:'Achats et ventes de dirigeants : baromètre hebdomadaire SEC et AMF | Actualites.fr',description:'Statistiques hebdomadaires des déclarations SEC et AMF collectées, classement documenté des sociétés par nombre de lignes.',noindex:!rows.length,body});
}
