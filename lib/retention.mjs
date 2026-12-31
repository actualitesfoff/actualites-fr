// Rétention : données publiques vérifiées du build, sans requête aux régulateurs.
import { operations, currencyOf, officialURL, money } from './pages.mjs';
import { esc, ownerDisplayName } from './render.mjs';
import { validCalendarDate } from './parse.mjs';
const DAY=86400000;
const path=(kind,slug)=>'/'+kind+'/'+encodeURIComponent(slug)+'/';
const validSlug=s=>typeof s==='string' && /^[a-z0-9][a-z0-9-]*$/.test(s);
export function retentionData(dir,forbes,files,nowIso,popularity=null){
 const end=nowIso.slice(0,10),start=new Date(Date.parse(end)-6*DAY).toISOString().slice(0,10);
 const entries=[], recent=[], seen=new Set();
 const entity=(kind,x)=>validSlug(x.slug)&&files[kind+'/'+x.slug+'/index.html']?{id:kind+':'+x.slug,kind,name:x.name,url:path(kind,x.slug),aliases:Object.values(x.ids||{}).filter(v=>typeof v==='string').slice(0,5),ops:[]}:null;
 const people=new Map();
 for(const p of dir.people.values()){
  const e=entity('dirigeant',p);if(e){entries.push(e);people.set(p.key,e);}
 }
 for(const c of dir.companies.values()){
  const e=entity('societe',c);if(!e)continue;entries.push(e);
  for(const g of operations(c.rows).main){
   const date=g.filingDate, cur=currencyOf(g);
   if(!['sec','amf'].includes(g.source)||!['achat','vente'].includes(g.direction)||!validCalendarDate(date)||date<start||date>end||!officialURL(g.url)||!Number.isFinite(g.value)||g.value<=0||!g.accession)continue;
   const owner=g.owners?.[0],p=owner&&people.get(dir.personOf(g,owner));
   const key=JSON.stringify([g.source,g.accession,g.direction,c.slug,owner?.cik||owner?.name||'',cur]);
   if(seen.has(key))continue;seen.add(key);
   const op={id:key,date,kind:g.direction,company:e.name,companyUrl:e.url,person:ownerDisplayName(owner),personUrl:p?.url||null,amount:g.value,currency:cur,formatted:money(g.value,cur,g.currency),source:g.source.toUpperCase(),official:g.url,planned:!!g.plan10b5_1};
   recent.push(op);e.ops.push(op);if(p)p.ops.push(op);
  }
 }
 for(const b of forbes||[]){
  if(!validSlug(b.slug)||!Number.isFinite(b.netWorthUsdBn)||b.netWorthUsdBn<0)continue;
  entries.push({id:'fortune:'+b.slug,kind:'fortune',name:b.display||b.name,url:'/milliardaires/#m-'+b.slug,aliases:[],worth:b.netWorthUsdBn,ops:[]});
 }
 recent.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 for(const e of entries)e.ops.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 const ranks={};
 for(const cur of ['EUR','USD'])for(const kind of ['achat','vente'])ranks[cur+':'+kind]=recent.filter(r=>r.currency===cur&&r.kind===kind).sort((a,b)=>b.amount-a.amount||a.id.localeCompare(b.id)).slice(0,5);
 const popular=popularArticles(popularity,files,end);
 return {start,end,releve:nowIso,entries,recent:recent.slice(0,12),ranks,popular};
}
export function popularArticles(report,files,end){
 if(!report?.complete||report.provider!=='ga4'||report.property!=='properties/571069193'||!validCalendarDate(report.end)||!validCalendarDate(report.start)||report.start>report.end||report.end>end||Date.parse(end)-Date.parse(report.end)>8*DAY||!Array.isArray(report.rows))return [];
 return report.rows.filter(r=>/^\/(analyses|lettre)\/[a-z0-9-]+\/$/.test(r.path)&&files[r.path.slice(1)+'index.html']&&Number.isInteger(r.views)&&r.views>=5&&Number.isInteger(r.users)&&r.users>=3).sort((a,b)=>b.views-a.views||a.path.localeCompare(b.path)).slice(0,5).map(r=>({path:r.path,title:(files[r.path.slice(1)+'index.html'].match(/<h1[^>]*>([^<]+)<\/h1>/)||[])[1]||r.path.split('/')[2].replace(/-/g,' '),views:r.views,start:report.start,end:report.end}));
}
const link=(url,name)=>'<a href="'+esc(url)+'">'+esc(name)+'</a>';
const row=r=>'<li>'+link(r.companyUrl,r.company)+' · '+(r.personUrl?link(r.personUrl,r.person):esc(r.person))+' · '+esc(r.kind)+' · <strong>'+esc(r.formatted)+'</strong> · '+esc(r.date)+(r.planned?' · plan programmé':'')+' · '+link(r.official,r.source)+'</li>';
export function retentionHome(data){
 const latest=data.recent.slice(0,6);
 const lists=Object.entries(data.ranks).map(([k,rs])=>'<div><h3>'+esc(k.replace(':',' · '))+'</h3>'+(rs.length?'<ol>'+rs.map(row).join('')+'</ol>':'<p>Aucune opération chiffrée admissible.</p>')+'</div>').join('');
 return '<section class="retention" id="explorer"><div class="wrap"><h2>Qui achète ? Qui vend ?</h2><p>Déclarations lues du '+esc(data.start)+' au '+esc(data.end)+' (date de dépôt). Les données peuvent être incomplètes ; les devises ne sont jamais additionnées.</p><div class="retention-grid"><div><h3>Dernières déclarations</h3>'+(latest.length?'<ul>'+latest.map(row).join('')+'</ul>':'<p>Aucun dépôt admissible dans la fenêtre disponible.</p>')+'</div><div><h3>Explorer les données</h3><form action="/recherche/" method="get" id="retention-search"><label for="retention-q">Société, dirigeant ou fortune</label><input id="retention-q" name="q" type="search" maxlength="80" autocomplete="off" placeholder="Nom, ticker, ISIN"><button type="submit">Rechercher</button></form><ul id="retention-results" aria-live="polite"></ul><p><a href="/mes-societes/">Mes sociétés</a> · <a href="/#retention-compare">Comparer</a> · <a href="/#retention-watch">Ma veille gratuite</a></p></div></div><h3>Plus grands achats et ventes déclarés sur sept jours</h3><div class="retention-grid">'+lists+'</div><h3>Analyses et dossiers à explorer</h3><p><a href="/analyses/">Analyses de la rédaction</a> · <a href="/barometre-hebdomadaire/">Baromètre hebdomadaire</a> · <a href="/milliardaires/">Fortunes</a></p>'+(data.popular?.length?'<h3>Articles les plus consultés</h3><p class="small">GA4, du '+esc(data.popular[0].start)+' au '+esc(data.popular[0].end)+' ; audience consentante uniquement.</p><ol>'+data.popular.map(r=>'<li>'+link(r.path,r.title)+'</li>').join('')+'</ol>':'<p class="small">Le classement des articles les plus consultés n’est publié que lorsque des données de fréquentation suffisantes sont disponibles.</p>')+'<div id="retention-compare"><h3>Comparer deux sociétés, dirigeants ou fortunes</h3><p class="small">Pour un dossier absent des listes, recherchez son nom ci-dessus et choisissez Comparer.</p><label for="retention-a">Premier dossier</label><select id="retention-a"><option value="">Choisir</option></select><label for="retention-b">Second dossier</label><select id="retention-b"><option value="">Choisir</option></select><div id="retention-comparison" aria-live="polite"></div></div><div id="retention-watch"><h3>Ma veille gratuite</h3><p>Choisissez un dossier à suivre. La liste est enregistrée uniquement sur cet appareil à votre demande. Les nouvelles déclarations apparaissent ici au retour sur le site ; aucun e-mail ou notification en arrière-plan.</p><button id="retention-save" type="button" disabled>Suivre le premier dossier</button><button id="retention-clear" type="button">Effacer ma veille</button><div id="retention-alerts" aria-live="polite"></div><p><a href="https://raw.githubusercontent.com/actualitesfoff/actualites-fr/donnees/public/alertes.xml" rel="nofollow">Flux Atom des alertes publiques</a></p></div><noscript><p>La comparaison et la veille locale demandent JavaScript. Les déclarations et classements restent consultables.</p></noscript><p class="small">Informations issues de déclarations réglementaires publiques, sans conseil en investissement. Fortunes : estimations Forbes au 1er mars 2026.</p></div></section>';
}
