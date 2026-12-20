import { esc } from './render.mjs';
import { layout } from './gabarit.mjs';
const DAY=86400000;
const url='/calendrier-financier/';
const amf='https://www.amf-france.org/sites/institutionnel/files/private/2024-12/2016-08-decembre-2024.pdf#page=37';
const eu='https://eur-lex.europa.eu/legal-content/FR/ALL/?uri=CELEX%3A32024R2809';
const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const validMonth=d=>typeof d==='string'&&/^\d{4}-\d{2}$/.test(d)&&validDay(d+'-01');
const link=(href,label)=>`<a href="${esc(href)}">${esc(label)}</a>`;
const validSource=s=>typeof s==='string'&&/^https:\/\/(?:www\.)?(?:lvmh\.com|totalenergies\.com)\//.test(s);
const indexable=h=>typeof h==='string'&&!/<meta name="robots" content="noindex/i.test(h);
const path=c=>`societe/${c.slug}/index.html`;
export function calendarEvents(config,nowIso){
 const today=nowIso.slice(0,10),checked=config?.verifieLe;
 if(!validDay(today)||!validDay(checked)||checked>today)return [];
 const stale=Date.parse(today)-Date.parse(checked)>30*DAY,out=[];
 for(const c of config.emetteurs||[]){
  if(!/^[A-Z]{2}[A-Z0-9]{10}$/.test(c.isin)||!validSource(c.source)||!validSource(c.identite))continue;
  for(const e of c.evenements||[]){
   const exact=validDay(e.date),month=validMonth(e.date);if(!exact&&!month)continue;
   if(exact?e.date<today:e.date<today.slice(0,7))continue;
   const window=exact&&!stale&&['annuel','semestriel'].includes(e.type)?new Date(Date.parse(e.date)-30*DAY).toISOString().slice(0,10):null;
   out.push({...e,nom:c.nom,isin:c.isin,source:c.source,identite:c.identite,checked,exact,stale,window});
  }
 }
 return out.sort((a,b)=>a.date.localeCompare(b.date)||a.nom.localeCompare(b.nom));
}
const note='Les dates sont celles des agendas officiels consultés, peuvent changer et ne confirment pas la publication effective. Pour les rapports annuels et semestriels, le repère J−30 est un calcul indicatif de l’article 19(11) MAR ; exceptions, restrictions internes et interdiction des opérations d’initiés subsistent. Aucune réouverture de la négociation n’est affirmée. Aucun calcul pour les dates incomplètes, les résultats trimestriels ou les sources non revérifiées depuis plus de 30 jours.';
const status=e=>e.stale?'Source à revérifier':!e.exact?'Jour non annoncé':e.window?'Repère J−30 : '+e.window:'Pas de période estimée';
export function addFinancialCalendar(files,dir,config,nowIso){
 const entries=calendarEvents(config,nowIso);if(!entries.length)return;
 const companies=new Map();for(const c of dir.companies.values())if(c.source==='amf'&&c.ids?.isin){const k=c.ids.isin;companies.set(k,companies.has(k)?null:c);}
 const company=e=>{const c=companies.get(e.isin);return c&&indexable(files[path(c)])?c:null;};
 const legal='<p>Références : '+link(amf,'Guide AMF de l’information périodique')+' · '+link(eu,'Règlement UE 2024/2809')+'.</p>';
 const body='<h1>Calendrier des résultats financiers et périodes d’abstention</h1><p class="lead">Dates annoncées par les émetteurs suivis, vérifiées le '+entries[0].checked+'. Couverture limitée aux calendriers consultés.</p><div class="tbl"><table><thead><tr><th>Société</th><th>Publication prévue</th><th>Date annoncée</th><th>Repère réglementaire</th><th>Source</th></tr></thead><tbody>'+entries.map(e=>{const c=company(e);return '<tr><td data-l="Société">'+(c?link('/societe/'+encodeURIComponent(c.slug)+'/',e.nom):esc(e.nom))+'</td><td data-l="Publication">'+esc(e.libelle)+'</td><td data-l="Date">'+e.date+'</td><td data-l="Repère">'+esc(status(e))+'</td><td data-l="Source">'+link(e.source,'Agenda officiel')+' · '+link(e.identite,'ISIN')+'</td></tr>';}).join('')+'</tbody></table></div><p>'+esc(note)+'</p>'+legal;
 files['calendrier-financier/index.html']=layout({root:'../',canonicalPath:'calendrier-financier/',title:'Calendrier des résultats financiers et périodes d’abstention | Actualites.fr',description:'Dates de résultats annoncées par les sociétés, agendas officiels et repères indicatifs J−30 sous MAR.',body,noindex:entries.every(e=>e.stale)});
 for(const [isin,c] of companies){if(!c||!indexable(files[path(c)]))continue;const list=entries.filter(e=>e.isin===isin);if(!list.length)continue;files[path(c)]=files[path(c)].replace('</main>','<section><h2 class="h2">Prochains résultats financiers annoncés</h2><ul>'+list.map(e=>'<li>'+e.date+' : '+esc(e.libelle)+' · '+esc(status(e))+' · '+link(e.source,'Agenda officiel')+'</li>').join('')+'</ul><p>'+esc(note)+'</p><p>'+link(url,'Calendrier financier et méthode')+'</p></section></main>');}
 for(const p of ['societes/index.html','analyses/index.html'])if(indexable(files[p]))files[p]=files[p].replace('</main>','<p>'+link(url,'Calendrier des résultats financiers et périodes d’abstention')+'</p></main>');
 if(!entries.every(e=>e.stale))for(const p of ['llms.txt','llms-full.txt'])if(typeof files[p]==='string')files[p]+='\n- [Calendrier des résultats financiers](https://actualites.fr/calendrier-financier/)\n';
}
