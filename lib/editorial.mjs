// Cycle rédactionnel sans validation humaine obligatoire. Module pur : aucun appel externe ni publication réelle.
// Les preuves doivent être fournies par un adaptateur de collecte fiable (pas par un formulaire de rédaction).
import { createHash } from 'node:crypto';
const MINUTE=60_000, DAY=86_400_000;
const SLOTS=[{draft:'06:30',review:'07:15',release:'08:00'},{draft:'11:30',review:'12:00',release:'12:30'},{draft:'17:30',review:'18:00',release:'18:30'}];
const paris=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const local=ms=>paris.format(new Date(ms)).replace(' ','T');
const stamp=val=>{const ms=Date.parse(val);if(!Number.isFinite(ms))throw Error('Horodatage invalide');return ms;};
const iso=val=>new Date(stamp(val)).toISOString();
const validDay=v=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
function toUTC(day,time){
  if(!validDay(day))throw Error('Date civile invalide');
  const target=day+'T'+time; const guess=Date.parse(target+'Z');
  for(const hours of [1,2]){const ms=guess-hours*60*MINUTE;if(local(ms)===target)return new Date(ms).toISOString();}
  throw Error('Conversion horaire impossible');
}
export function editorialWindows(day){
  return SLOTS.map(s=>Object.fromEntries(Object.entries(s).map(([k,v])=>[k,toUTC(day,v)])));
}
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[<>\u0000-\u001f]/.test(v);
function officialURL(s){
  try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&(
    (u.hostname==='www.sec.gov'&&/^\/Archives\/edgar\/data\//i.test(u.pathname))||
    (u.hostname==='bdif.amf-france.org'&&u.pathname.startsWith('/back/api/v1/documents/')));}
  catch{return false;}
}
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export function checkedFact(row){
  if(!row||!text(row.id,240)||!text(row.accession,100)||!officialURL(row.url)||
    !text(row.issuer?.name,180)||!validDay(row.date)||!validDay(row.filingDate)||row.filingDate<row.date||
    !['achat','vente'].includes(row.direction)||!Number.isFinite(row.shares)||row.shares<=0||
    !Number.isFinite(row.value)||row.value<=0||!text(row.codeLabel,180))return null;
  let currency=row.currency;
  if(row.source==='sec'&&row.url.startsWith('https://www.sec.gov/')&&currency==null)currency='USD';
  else if(row.source==='amf'&&row.url.startsWith('https://bdif.amf-france.org/')&&/^(euro|eur|euros)$/i.test(currency))currency='EUR';
  else if(!(row.source==='sec'&&row.url.startsWith('https://www.sec.gov/')||row.source==='amf'&&row.url.startsWith('https://bdif.amf-france.org/')))return null;
  if(!['EUR','USD'].includes(currency))return null; // Devise ambiguë ou autre : examen séparé, jamais conversion.
  return {id:row.id,accession:row.accession,url:row.url,issuer:row.issuer.name,date:row.date,filingDate:row.filingDate,
    direction:row.direction,shares:row.shares,value:row.value,currency,codeLabel:row.codeLabel,plan10b5_1:row.plan10b5_1??null};
}
const factKey=f=>new URL(f.url).hostname+':'+f.accession; // Une déclaration par article, même si le lien change.
const amount=f=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:f.currency,maximumFractionDigits:2}).format(f.value);
const quantity=f=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:3}).format(f.shares);
export function renderDraft(f){
  return {title:f.issuer+' : '+(f.direction==='achat'?'un achat':'une vente')+' déclaré de '+amount(f),
    paragraphs:[`Une déclaration publiée le ${f.filingDate} indique une opération sur les titres de ${f.issuer}, réalisée le ${f.date}. Son libellé est « ${f.codeLabel} ».`,
      `La déclaration porte sur ${quantity(f)} titres, pour un montant de ${amount(f)} dans la devise déclarée. Ces chiffres décrivent la transaction, pas la valeur actuelle des titres.`,
      'La déclaration ne permet pas, à elle seule, de déduire les motivations du déclarant ou les perspectives du titre. Consultez le document réglementaire original.'],
    sources:[f.url]};
}
function gate(article,rows,now){
  const current=rows.map(checkedFact).filter(Boolean).filter(f=>f.id===article.fact.id&&f.url===article.fact.url);
  if(current.length!==1||hash(current[0])!==article.proof)return 'Preuve absente, modifiée ou ambiguë';
  if(Date.parse(article.fact.filingDate+'T00:00:00Z')>stamp(now))return 'Déclaration future';
  if(!article.publishedAt&&stamp(now)-Date.parse(article.fact.filingDate+'T00:00:00Z')>=2*DAY)return 'Déclaration trop ancienne pour ce lancement';
  if(!article.reviewedAt&&hash(article.content)!==hash(renderDraft(current[0])))return 'Texte non relu différent de la rédaction factuelle';
  if(!text(article.content.title,260)||!Array.isArray(article.content.paragraphs)||article.content.paragraphs.length<3||
    !article.content.paragraphs.every(p=>text(p,4000))||article.content.sources?.length!==1||article.content.sources[0]!==article.fact.url)return 'Contenu ou source invalide';
  return null;
}
export function draftFromEvidence({rows,existing=[],day,slot,now,limit=3}){
  if(!Array.isArray(rows)||!Number.isInteger(limit)||limit<1||limit>4)throw Error('Entrée invalide');
  const window=editorialWindows(day)[slot];if(!window)throw Error('Créneau invalide');
  const ms=stamp(now);
  // Ne pas faire passer une rédaction tardive pour un créneau normal; conserver au moins la fenêtre prévue.
  if(ms<stamp(window.draft)||ms>stamp(window.review))return [];
  const seen=new Set(existing.map(a=>factKey(a.fact)));
  const facts=rows.map(checkedFact).filter(Boolean).filter(f=>{
    const d=Date.parse(f.filingDate+'T00:00:00Z');
    return ms-d>=0&&ms-d<2*DAY;
  });
  const result=[];
  // Pas de quota forcé; élimine les transactions trop modestes ou les lignes répétées.
  for(const f of facts.filter(f=>f.value>=100_000).sort((a,b)=>b.filingDate.localeCompare(a.filingDate)||a.id.localeCompare(b.id))){
    const duplicate=facts.filter(x=>factKey(x)===factKey(f)).length!==1;
    if(duplicate||seen.has(factKey(f)))continue;
    const article={id:'declaration-'+hash(factKey(f)).slice(0,24),fact:f,proof:hash(f),content:renderDraft(f),
      createdAt:iso(now),releaseAt:window.release,status:'scheduled',version:1,reviewedAt:null,
      publishedAt:null,modifiedAt:null,history:[{action:'draft',at:iso(now),actor:'system'}]};
    if(gate(article,rows,now))continue;
    result.push(article);seen.add(factKey(f));if(result.length===limit)break;
  }
  return result;
}
function event(a,changes,action,actor,now){
  return {...a,...changes,version:a.version+1,history:[...a.history,{action,actor,at:iso(now),version:a.version+1}]};
}
// L'adaptateur doit authentifier l'identité de Max et effectuer une écriture CAS sur version.
export function editorAction(a,{action,content,version,now,actor}){
  if(actor!=='max-wog'||version!==a.version)throw Error('Éditeur non autorisé ou version obsolète');
  if(stamp(now)<stamp(a.createdAt))throw Error('Horloge antérieure');
  if(action==='hold'&&['scheduled','ready'].includes(a.status))return event(a,{status:'held'},action,actor,now);
  if(action==='resume'&&a.status==='held')return event(a,{status:'scheduled'},action,actor,now);
  if(action==='correct'&&['scheduled','held','ready','published'].includes(a.status)){
    if(!content||!text(content.title,260)||!Array.isArray(content.paragraphs)||content.paragraphs.length<3||
      !content.paragraphs.every(p=>text(p,4000))||content.sources?.length!==1||content.sources[0]!==a.fact.url)throw Error('Correction invalide');
    return event(a,{content,reviewedAt:iso(now),modifiedAt:a.publishedAt?iso(now):null,
      status:a.publishedAt?'correction-ready':a.status==='held'?'held':'scheduled'},action,actor,now);
  }
  throw Error('Transition éditoriale interdite');
}
export function releaseDecision(a,{rows,now}){
  if(!['scheduled','correction-ready'].includes(a.status)||(!a.publishedAt&&stamp(now)<stamp(a.releaseAt)))return a;
  const error=gate(a,rows,now);
  return error?event(a,{status:'held',reason:error},'blocked','system',now):event(a,{status:'ready',reason:null},'ready','system',now);
}
// Appelé uniquement après contrôle indépendant de la version effectivement publique; "ready" ne signifie pas publié.
export function confirmPublication(a,{version,publicVersion,now}){
  if(a.status!=='ready'||version!==a.version||publicVersion!==a.version)throw Error('Version publique non confirmée');
  if(stamp(now)<stamp(a.releaseAt))throw Error('Publication prématurée');
  return event(a,{status:'published',publishedAt:a.publishedAt??iso(now),modifiedAt:a.publishedAt?iso(now):null},'published','system',now);
}
