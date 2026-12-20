import { createHash } from 'node:crypto';
import { esc } from './render.mjs';
import { currencyOf, money, officialURL, sourceName } from './pages.mjs';
import { monthlyStats } from './seo-cycle.mjs';
const HOST='https://actualites.fr';
const DAY=86400000;
const validDate=d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
const dateOnly=d=>typeof d==='string'?d.slice(0,10):'';
const iso=d=>new Date(d).toISOString().slice(0,10);
const unique=rows=>{
 const seen=new Set();
 return rows.filter(r=>{
  if(!['sec','amf'].includes(r.source)||!r.id||!officialURL(r.url)||seen.has(r.source+':'+r.id)) return false;
  seen.add(r.source+':'+r.id);return true;
 });
};
const usableDate=r=>validDate(r.date)&&!r.flags?.includes('date_posterieure');
const format=(v,c)=>money(v,c);
const ld=x=>'<script type="application/ld+json">'+JSON.stringify(x).replace(/</g,'\\u003c')+'</script>\n';

// Les chiffres sont des lignes distinctes et des montants bruts connus, pas des achats nets ni des positions.
export function factualSummary(entity,kind,nowIso){
 const end=nowIso.slice(0,10),start=iso(Date.parse(end)-29*DAY);
 const rows=unique(entity.rows).filter(r=>usableDate(r)&&r.date>=start&&r.date<=end);
 const sides={achat:{n:0,unknown:0,values:{}},vente:{n:0,unknown:0,values:{}}};
 for(const r of rows){
  const b=sides[r.direction];if(!b)continue;b.n++;
  const c=currencyOf(r);
  if(!c||!Number.isFinite(r.value)||r.value<0){b.unknown++;continue;}
  b.values[c]=(b.values[c]||0)+r.value;
 }
 const phrase=(b,singular,plural)=>b.n+' '+(b.n===1?singular:plural)+' (lignes distinctes)'+(Object.keys(b.values).length?', montants bruts connus : '+Object.entries(b.values).map(([c,v])=>format(v,c)).join(' et '):'')+(b.unknown?', '+b.unknown+' sans montant comparable':'');
 const latest=[...rows].sort((a,b)=>b.date.localeCompare(a.date)||String(a.id).localeCompare(String(b.id)))[0];
 const sources=[...new Set(rows.map(sourceName))].join(' et ');
 const name=esc(entity.name);
 return '<p class="lead geo-resume"><strong>Sur les 30 jours du '+start+' au '+end+' :</strong> '+name+' : '+(rows.length?'selon les déclarations '+esc(sources)+' lues par Actualites.fr, '+esc(phrase(sides.achat,'achat déclaré','achats déclarés'))+' et '+esc(phrase(sides.vente,'cession déclarée','cessions déclarées'))+'. Dernière ligne datée du '+latest.date+' (<a href="'+esc(latest.url)+'">'+sourceName(latest)+'</a>).':'aucune ligne admissible retrouvée dans la collecte consultée.')+' La couverture est partielle ; une absence de déclaration ne prouve pas une absence de transaction. <a href="/methode/">Méthode</a>.</p>';
}

const intro='# Actualites.fr\n\n> Média français de renseignement financier édité par DeepSci Labs LLC : qui achète, qui vend. Déclarations publiques SEC EDGAR (formulaires 4), AMF BDIF (article 19 MAR) et rapports du Congrès américain (STOCK Act).\n\nLes données sont collectées périodiquement, avec des limites de couverture, et non en temps réel garanti. Les acquisitions automatiques, remises et ventes fiscales sont distinguées selon les libellés et notes disponibles. Les formulaires 144 constituent des intentions, pas des ventes réalisées ; leur couverture systématique n’est pas attestée. Les rapports du Congrès sont réservés à l’information du public conformément aux restrictions légales. Aucun conseil en investissement.\n';
const links=[
 ['Sociétés','/societes/'],['Dirigeants et déclarants','/dirigeants/'],['Milliardaires','/milliardaires/'],['Élus américains','/elus/'],['Analyses réglementaires','/analyses/'],['Statistiques des achats convergents','/analyses/achats-convergents-statistiques/'],['Concentration des transactions','/analyses/concentration-transactions-dirigeants/'],['Statistiques 10b5-1','/analyses/ventes-programmees-statistiques/'],['Statistiques des délais AMF','/analyses/delais-amf-statistiques/'],['Baromètre hebdomadaire','/barometre-hebdomadaire/'],['Baromètre mensuel et trimestriel','/barometre-declarations/'],['Méthode','/methode/'],['Sources et conditions de réutilisation','/sources/'],['Corrections','/corrections/'],['État de la collecte','/radar/'],['Lettre du matin','/lettre/'],['Flux Atom des analyses','/analyses.xml'],['Flux Atom des opérations exceptionnelles','/operations-exceptionnelles.xml'],['Plan du site','/sitemap.xml']
];
export function llmsFiles(){
 const short=intro+'\n## Pages et flux\n'+links.map(([label,path])=>'- ['+label+']('+HOST+path+')').join('\n')+'\n';
 return {'llms.txt':short,'llms-full.txt':short+'\n## Méthodologie détaillée\n\nLes synthèses agrègent des lignes identifiées de déclarations officielles. La date de transaction diffère de la date de dépôt. Les montants connus sont bruts, non convertis et ventilés par devise. Un code d’achat ou de cession ne prouve pas une intention personnelle. Les plans 10b5-1 sont qualifiés selon le document ou les notes. Les données Forbes sont les estimations de l’édition 2026 à la date affichée, pas des valorisations en direct. Les statistiques mensuelles et trimestrielles décrivent uniquement la collecte visible ; les périodes peuvent être incomplètes. Le CSV agrégé public ne contient pas les données des élus. Pour citer une opération, privilégier la date, la source officielle et le lien de la fiche. Les conditions de réutilisation figurent dans les pages Sources et CGU.\n'};
}

// Flux public gratuit : cessions documentées > 5 M EUR par dépôt, retards AMF > 30 jours ouvrés
// signalés par le parseur, achats convergents d'au moins deux déclarants identifiés dans les 14 jours.
export function exceptionalFeed(dir,nowIso){
 const end=nowIso.slice(0,10),start=iso(Date.parse(end)-13*DAY),entries=[];
 const add=(c,key,title,summary,day)=>entries.push({id:HOST+'/operations-exceptionnelles.xml#'+createHash('sha256').update(c.key+'|'+key).digest('hex'),title:c.name+' : '+title,summary,day,url:HOST+'/societe/'+c.slug+'/'});
 for(const c of dir.companies.values()){
  const rows=unique(c.rows).filter(r=>usableDate(r)&&r.date<=end&&validDate(dateOnly(r.filingDate||r.receptionDate))&&dateOnly(r.filingDate||r.receptionDate)>=start&&dateOnly(r.filingDate||r.receptionDate)<=end);
  const deposits=new Map(),people=new Map();
  for(const r of rows){
   const day=dateOnly(r.filingDate||r.receptionDate);
   if(r.direction==='vente'&&currencyOf(r)==='EUR'&&Number.isFinite(r.value)&&r.value>=0&&r.accession){
    const k=r.source+'|'+r.accession;const d=deposits.get(k)||{v:0,day,url:r.url};d.v+=r.value;if(day>d.day)d.day=day;deposits.set(k,d);
   }
   if(r.source==='amf'&&r.flags?.some(f=>/^tardive:\d+$/.test(f)&&Number(f.slice(8))>30)) add(c,'retard|'+r.id,'retard AMF signalé de plus de 30 jours ouvrés','Indicateur du parseur, pas une infraction établie. Source : '+r.url,day);
   if(r.direction==='achat'&&r.date>=start&&r.owners?.[0]&&dir.personOf){
    const p=dir.people.get(dir.personOf(r,r.owners[0]));if(p&&(r.source==='amf'||p.cik))people.set(p.key,{day,url:r.url});
   }
  }
  for(const [k,d] of deposits) if(d.v>5000000)add(c,'cession|'+k,'cessions déclarées supérieures à 5 M EUR','Montant brut connu : '+format(d.v,'EUR')+'. Source : '+d.url,d.day);
  if(people.size>=2){const ps=[...people.values()];add(c,'achats|'+[...people.keys()].sort().join('|'),'achats convergents déclarés',people.size+' déclarants identifiés sur la fenêtre de 14 jours. Source : '+ps[0].url+' ; voir la fiche pour les documents. Aucune coordination ni intention déduite.',ps.map(p=>p.day).sort().at(-1));}
 }
 entries.sort((a,b)=>b.day.localeCompare(a.day)||a.id.localeCompare(b.id));
 return '<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="fr"><id>'+HOST+'/operations-exceptionnelles.xml</id><title>Actualites.fr : opérations exceptionnelles déclarées</title><link rel="self" href="'+HOST+'/operations-exceptionnelles.xml"/><updated>'+esc(nowIso)+'</updated><author><name>Actualites.fr</name></author>'+entries.slice(0,100).map(e=>'<entry><id>'+esc(e.id)+'</id><title>'+esc(e.title)+'</title><link href="'+esc(e.url)+'"/><updated>'+e.day+'T00:00:00Z</updated><summary>'+esc(e.summary)+'</summary></entry>').join('')+'</feed>';
}

export function quarterRows(months){
 const groups=new Map();
 for(const r of months){
  const q=r.month.slice(0,4)+'-T'+Math.ceil(Number(r.month.slice(5))/3),k=q+'|'+r.source;
  if(!groups.has(k))groups.set(k,{quarter:q,source:r.source,lines:0,buys:0,sales:0,other:0,plans:0,late:0});
  const g=groups.get(k);for(const field of ['lines','buys','sales','other','plans','late'])g[field]+=r[field];
 }
 return [...groups.values()].sort((a,b)=>b.quarter.localeCompare(a.quarter)||a.source.localeCompare(b.source));
}

export function geoPages(files,dir,elus,nowIso){
 Object.assign(files,llmsFiles());
 files['operations-exceptionnelles.xml']=exceptionalFeed(dir,nowIso);
 for(const [kind,map] of [['societe',dir.companies],['dirigeant',dir.people]])for(const entity of map.values()){
  const path=kind+'/'+entity.slug+'/index.html',html=files[path];
  if(html&&!/name="robots" content="noindex/i.test(html))files[path]=html.replace('</h1>','</h1>'+factualSummary(entity,kind,nowIso));
 }
 const path='barometre-declarations/index.html', months=monthlyStats(dir,nowIso);
 if(months.length&&files[path]){
  const q=quarterRows(months);
  const table='<h2 class="h2">Synthèse trimestrielle</h2><p>Sommes des lignes mensuelles, sans addition des nombres de sociétés ou de documents distincts. Trimestres partiels possibles, notamment le trimestre en cours.</p><div class="tbl"><table><thead><tr><th>Trimestre</th><th>Source</th><th>Lignes</th><th>Achats</th><th>Ventes</th><th>Autres</th><th>Plans 10b5-1</th><th>Retards AMF</th></tr></thead><tbody>'+q.map(r=>'<tr>'+[r.quarter,r.source.toUpperCase(),r.lines,r.buys,r.sales,r.other,r.source==='sec'?r.plans:'n.a.',r.source==='amf'?r.late:'n.a.'].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  files[path]=files[path].replace('</main>',table+'</main>');
  const schemas=['sec','amf'].flatMap(source=>{
   const dates=unique([...dir.companies.values()].flatMap(c=>c.rows)).filter(r=>r.source===source&&usableDate(r)&&r.date<=nowIso.slice(0,10)).map(r=>r.date).sort();
   if(!dates.length)return [];
   return [{'@context':'https://schema.org','@type':'Dataset','@id':HOST+'/barometre-declarations/#'+source,name:'Déclarations collectées '+source.toUpperCase(),description:'Statistiques agrégées de la collecte partielle Actualites.fr, par mois et source.',url:HOST+'/barometre-declarations/',temporalCoverage:dates[0]+'/'+dates.at(-1),creator:{'@type':'Organization',name:'DeepSci Labs LLC',url:HOST+'/a-propos/'},isAccessibleForFree:true,usageInfo:HOST+'/sources/',distribution:{'@type':'DataDownload',encodingFormat:'text/csv',contentUrl:HOST+'/barometre-declarations/statistiques.csv'}}];
  });
  files[path]=files[path].replace('</head>',schemas.map(ld).join('')+'</head>');
 }
 // Les élus : aucune distribution de données vendue, fourchettes et limites légales.
 const ed=elus?.recent?.filter(r=>validDate(r.date)&&r.date<=nowIso.slice(0,10)).map(r=>r.date).sort()||[];
 if(ed.length&&files['elus/index.html'])files['elus/index.html']=files['elus/index.html'].replace('</head>',ld({'@context':'https://schema.org','@type':'Dataset',name:'Déclarations publiques des élus américains consultées',description:'Rapports publics STOCK Act, montants en fourchettes, information du public uniquement.',url:HOST+'/elus/',temporalCoverage:ed[0]+'/'+ed.at(-1),creator:{'@type':'Organization',name:'DeepSci Labs LLC'},isAccessibleForFree:true,usageInfo:HOST+'/sources/'})+'</head>');
 for(const k of ['analyses/index.html','barometre-declarations/index.html'])if(files[k])files[k]=files[k].replace('</main>','<p><a href="/operations-exceptionnelles.xml">Flux Atom des opérations exceptionnelles</a></p></main>');
}



