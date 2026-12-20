import { layout } from './gabarit.mjs';
import { esc } from './render.mjs';
import { officialURL } from './pages.mjs';
const host = 'https://actualites.fr';
const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
const urlFor = path => host + '/' + path.replace(/index\.html$/, '');
const json = x => JSON.stringify(x).replace(/</g, '\\u003c');
const schema = x => '<script type="application/ld+json">'+json(x)+'</script>\n';
const addHead = (html, content) => html.replace('</head>', content+'</head>');

// Comptages documentaires, par date déclarée d'opération ; jamais de rendement ni de somme de devises.
export function monthlyStats(dir, nowIso) {
 const end = nowIso.slice(0,10);
 const seen = new Set(), buckets = new Map(), clusters = new Map();
 for (const c of dir.companies.values()) for (const r of c.rows) {
  if (!['amf','sec'].includes(r.source) || !officialURL(r.url) || !r.id || !date(r.date) || r.date > end || r.flags?.includes('date_posterieure')) continue;
  const key = r.source+':'+r.id;
  if(seen.has(key)) continue;
  seen.add(key);
  const month=r.date.slice(0,7), k=r.source+':'+month;
  if(!buckets.has(k)) buckets.set(k,{month,source:r.source,lines:0,buys:0,sales:0,other:0,plans:0,late:0,docs:new Set(),companies:new Set()});
  const b=buckets.get(k); b.lines++; b.docs.add(r.url); b.companies.add(c.key);
  if(r.direction==='achat') b.buys++;
  else if(r.direction==='vente') b.sales++;
  else b.other++;
  if(r.source==='sec' && r.direction==='vente' && ['document','note'].includes(r.plan10b5_1)) b.plans++;
  if(r.source==='amf' && r.flags?.some(f=>/^tardive:\d+$/.test(f))) b.late++;
  // Seulement les personnes déjà identifiées dans l'annuaire, et non les proches masqués.
  if(r.direction==='achat' && r.owners?.[0] && dir.personOf) {
   const p=dir.people.get(dir.personOf(r,r.owners[0]));
   if(p && (r.source==='amf' || p.cik)) {
    const ck=k+':'+c.key;
    if(!clusters.has(ck)) clusters.set(ck,{bucket:k,people:new Set()});
    clusters.get(ck).people.add(p.key);
   }
  }
 }
 const clusterCounts=new Map();
 for(const x of clusters.values()) if(x.people.size>=2) clusterCounts.set(x.bucket,(clusterCounts.get(x.bucket)||0)+1);
 return [...buckets.entries()].map(([key,b])=>({...b,docs:b.docs.size,companies:b.companies.size,clusters:clusterCounts.get(key)||0})).sort((a,b)=>b.month.localeCompare(a.month)||a.source.localeCompare(b.source));
}

export function studiesPages(dir, nowIso) {
 const rows=monthlyStats(dir,nowIso);
 const files={};
 const csv='mois,source,lignes,achats,ventes,autres,documents,societes,ventes_plan_10b5_1,retards_amf_signales,societes_achats_convergents\n'+rows.map(r=>[r.month,r.source,r.lines,r.buys,r.sales,r.other,r.docs,r.companies,r.source==='sec'?r.plans:'',r.source==='amf'?r.late:'',r.clusters].join(',')).join('\n')+'\n';
 const body='<h1>Baromètre mensuel des achats et ventes de dirigeants</h1><p class="lead">Déclarations SEC et AMF présentes dans notre collecte au '+esc(nowIso.slice(0,10))+'.</p>'+
 (rows.length?'<p><a href="/barometre-declarations/statistiques.csv" download>Télécharger les statistiques agrégées (CSV)</a> · <a href="/observatoire-declarations/">Couverture de la collecte</a></p><div class="tbl"><table><thead><tr><th>Mois</th><th>Source</th><th>Lignes</th><th>Achats</th><th>Ventes</th><th>Autres</th><th>Documents</th><th>Sociétés</th><th>Ventes 10b5-1</th><th>Retards AMF signalés</th><th>Sociétés avec achats convergents</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+[r.month,r.source.toUpperCase(),r.lines,r.buys,r.sales,r.other,r.docs,r.companies,r.source==='sec'?r.plans:'n.a.',r.source==='amf'?r.late:'n.a.',r.clusters].map(x=>'<td>'+esc(String(x))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>Aucune ligne admissible dans la collecte disponible. Aucun résultat statistique publié.</p>')+
 '<h2 class="h2">Méthode et limites</h2><p>Comptage des lignes distinctes par source et identifiant, rattachées au mois de la date d’opération déclarée. Seuls les liens SEC ou BDIF et les dates valides sont retenus ; dates postérieures signalées exclues. Une ligne ne correspond pas nécessairement à un ordre unique. Les documents désignent des URL distinctes. Les catégories achat, vente et autre sont celles du moteur de qualification. Les ventes 10b5-1 sont les lignes SEC comportant une mention du plan, non une preuve d’absence d’information privilégiée. Les retards AMF sont ceux signalés par le parseur, non des infractions établies. Les achats convergents désignent une société pour laquelle au moins deux déclarants distincts identifiés ont acheté durant le même mois, sans présumer une décision coordonnée. Les mois et sources peuvent être incomplets ; aucune extrapolation ni comparaison de performance.</p><p><a href="/analyses/">Guides réglementaires</a> · <a href="/methode/">Méthode</a> · <a href="/sources/">Sources</a> · <a href="/corrections/">Corrections</a>.</p>';
 files['barometre-declarations/index.html']=layout({root:'../',canonicalPath:'barometre-declarations/',title:'Baromètre mensuel des transactions de dirigeants SEC et AMF | Actualites.fr',description:'Statistiques originales mensuelles des déclarations collectées : achats, ventes, plans 10b5-1 et retards AMF, avec protocole et CSV.',noindex:!rows.length,body});
 if(rows.length) files['barometre-declarations/statistiques.csv']=csv;
 return files;
}

// Ajoute des entités uniquement aux pages présentant une identité documentée, sans enrichissement supposé.
export function enrichSeo(files, dir) {
 for(const [kind,map] of [['societe',dir.companies],['dirigeant',dir.people]]) for(const x of map.values()){
  const path=kind+'/'+x.slug+'/index.html', html=files[path];
  if(!html || /name="robots" content="noindex/i.test(html)) continue;
  const url=urlFor(path);
  const identifiers=kind==='societe'?Object.entries(x.ids||{}).filter(([k,v])=>v && ['cik','lei','isin'].includes(k)).map(([k,v])=>({'@type':'PropertyValue',propertyID:k.toUpperCase(),value:String(v)})):x.cik?[{'@type':'PropertyValue',propertyID:'CIK',value:String(x.cik)}]:[];
  const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Actualites.fr',item:host+'/'},{'@type':'ListItem',position:2,name:kind==='societe'?'Sociétés':'Déclarants',item:host+'/'+(kind==='societe'?'societes/':'dirigeants/')},{'@type':'ListItem',position:3,name:x.name,item:url}]};
  const item=kind==='societe'&&identifiers.length?{'@context':'https://schema.org','@type':'Organization','@id':url+'#entity',name:x.name,url,identifier:identifiers}:kind==='dirigeant'&&x.cik&&!x.personneMorale&&x.roles?.some(role=>/directeur|dirigeant|administrateur|président|officer|director/i.test(role))?{'@context':'https://schema.org','@type':'Person','@id':url+'#entity',name:x.name,url,identifier:identifiers}:null;
  files[path]=addHead(html,schema(breadcrumb)+(item?schema(item):''));
 }
 // Canonique pour toutes les pages générées indexables, y compris les pages institutionnelles.
 for(const [path,html] of Object.entries(files)){
  if(!path.endsWith('/index.html')||/name="robots" content="noindex/i.test(html)) continue;
  if(!/<link rel="canonical"/i.test(html)) files[path]=addHead(html,'<link rel="canonical" href="'+esc(urlFor(path))+'">\n');
 }
}

// Contrôle déterministe avant publication. Aucune requête réseau ni coût supplémentaire.
export function seoGate(files) {
 const urls=[...files['sitemap-site.xml'].matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 const set=new Set(urls);
 if(set.size!==urls.length) throw Error('Sitemap : doublons');
 let checked=0;
 for(const [path,html] of Object.entries(files)){
  if(!path.endsWith('/index.html')) continue;
  const url=urlFor(path);
  const noindex=/name="robots" content="noindex/i.test(html);
  if(noindex===set.has(url)) throw Error('Sitemap incohérent : '+path);
  if(!noindex && !html.includes('rel="canonical" href="'+url+'"')) throw Error('Canonique incohérente : '+path);
  checked++;
 }
 return {checked,indexables:urls.length};
}
