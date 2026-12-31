import {editorAuthorized,machineAuthorized} from './auth.mjs';
import {getArticle,listArticles,listRevisions,insertArticle,saveArticle,listActive} from './store.mjs';
import {draftFromEvidence,editorAction,releaseDecision,editorialWindows} from '../../lib/editorial.mjs';
const HEADER={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const response=(body,status=200,type='text/plain; charset=utf-8')=>new Response(body,{status,headers:{...HEADER,'Content-Type':type}});
const j=(data,status=200)=>response(JSON.stringify(data),status,'application/json; charset=utf-8');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idOk=s=>/^declaration-[a-f0-9]{24}$/.test(s);
const date=x=>x?new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'}).format(new Date(x)):'Non publiée';
const layout=(title,body)=>response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Actualites.fr</title><style>
  *{box-sizing:border-box}body{font:15px/1.6 system-ui,sans-serif;background:#f2f4f3;color:#19332d;margin:0}header{background:#123d32;color:white;padding:20px max(24px,calc((100vw - 1060px)/2));font-weight:700;font-size:21px}main{max-width:1060px;margin:32px auto;padding:0 20px}a{color:#176247}h1{font-size:30px;line-height:1.2}.panel{background:#fff;border:1px solid #d6dfdb;border-radius:8px;padding:24px;margin:16px 0}.meta{color:#54645f;font-size:13px}label{display:block;font-weight:600;margin-top:16px}input,textarea{width:100%;padding:10px;border:1px solid #aebcb6;border-radius:5px;font:inherit;color:inherit}textarea{min-height:250px}button{padding:10px 16px;margin:12px 8px 0 0;background:#175b45;color:white;border:0;border-radius:5px;cursor:pointer;font:inherit}button[name=action][value=hold]{background:#923a27}.status{font-size:12px;background:#e4eee8;padding:4px 8px;border-radius:4px}ul{padding-left:20px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:12px;border-bottom:1px solid #dbe3df}@media(max-width:600px){table,tbody,tr,th,td{display:block}thead{display:none}td{padding:5px}tr{padding:10px;border-bottom:1px solid #dbe3df}}</style></head>
  <body><header>Actualites.fr · Rédaction</header><main>${body}</main></body></html>`,200,'text/html; charset=utf-8');
const status={scheduled:'Programmé',held:'Suspendu',ready:'Prêt',published:'Publié','correction-ready':'Correction à publier'};
function listing(articles){
  return layout('File éditoriale',`<h1>File éditoriale</h1><p>Les candidats sont publiables après contrôle à échéance, sans approbation manuelle obligatoire.</p><div class="panel"><table><thead><tr><th>Article</th><th>Échéance</th><th>État</th></tr></thead><tbody>${articles.map(a=>`<tr><td><a href="/article/${esc(a.id)}">${esc(a.content.title)}</a></td><td>${esc(date(a.releaseAt))}</td><td><span class="status">${esc(status[a.status])}</span></td></tr>`).join('')||'<tr><td>Aucun brouillon enregistré.</td></tr>'}</tbody></table></div>`);
}
function detail(a,revisions){
  const actions=['scheduled','ready'].includes(a.status)?'<button name="action" value="hold">Suspendre</button>':a.status==='held'?'<button name="action" value="resume">Reprendre</button>':'';
  return layout('Modifier un article',`<p><a href="/">Retour à la file</a></p><h1>${esc(a.content.title)}</h1><p class="meta">${esc(status[a.status])} · Version ${a.version} · Échéance ${esc(date(a.releaseAt))} · Publication ${esc(date(a.publishedAt))}</p>
  ${a.reason?`<p>${esc(a.reason)}</p>`:''}<div class="panel"><h2>Source réglementaire</h2><p><a href="${esc(a.fact.url)}" rel="noreferrer" target="_blank">Document original</a> · ${esc(a.fact.accession)}</p>
  <form method="post"><input type="hidden" name="version" value="${a.version}"><label for="title">Titre</label><input id="title" name="title" maxlength="260" required value="${esc(a.content.title)}"><label for="body">Texte (paragraphes séparés par une ligne vide)</label><textarea id="body" name="body" required maxlength="16000">${esc(a.content.paragraphs.join('\n\n'))}</textarea>
  <button name="action" value="correct">Enregistrer la correction</button>${actions}</form></div><div class="panel"><h2>Historique</h2><ul>${revisions.map(v=>`<li>Version ${v.version} · ${esc(v.history.at(-1)?.action)} · ${esc(date(v.history.at(-1)?.at))}</li>`).join('')}</ul></div>`);
}
async function bodyWithin(req,max){
  const reader=req.body?.getReader(); if(!reader)throw Error('Corps absent');let all=[],len=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;len+=value.byteLength;if(len>max){await reader.cancel();throw Error('Corps trop grand');}all.push(value);}}finally{reader.releaseLock();}
  const buffer=new Uint8Array(len);let off=0;for(const value of all){buffer.set(value,off);off+=value.length;}
  return new TextDecoder('utf-8',{fatal:true}).decode(buffer);
}
function allowedOrigin(req,env){return Boolean(env.EDITOR_ORIGIN)&&[env.EDITOR_ORIGIN,env.EDITOR_INTERNAL_ORIGIN].includes(new URL(req.url).origin);}
function sameOrigin(req,env){return allowedOrigin(req,env)&&req.headers.get('Origin')===env.EDITOR_ORIGIN;}
const dayAt=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
async function systemRun(request,env,now){
  if(!machineAuthorized(request,env))return response('Interdit',403);
  if(request.method!=='POST'||!request.headers.get('Content-Type')?.startsWith('application/json'))return response('Méthode refusée',405);
  const data=JSON.parse(await bodyWithin(request,2_000_000));
  const observed=Date.parse(data.observedAt);
  if(!Number.isFinite(observed)||observed>Date.parse(now)||Date.parse(now)-observed>3*3600000||
    !Array.isArray(data.rows)||data.rows.length>1500)return j({error:'Collecte absente ou ancienne'},422);
  let inserted=0,ready=0,held=0;
  for(let slot=0;slot<3;slot++){
    const existing=await listArticles(env.DB),day=dayAt(now),releaseAt=editorialWindows(day)[slot].release;
    const limit=3-existing.filter(a=>a.releaseAt===releaseAt).length;if(limit<=0)continue;
    const candidates=draftFromEvidence({rows:data.rows,existing,day,slot,now,limit});
    for(const a of candidates)if(await insertArticle(env.DB,a))inserted++;
  }
  for(const a of await listActive(env.DB)){
    const next=releaseDecision(a,{rows:data.rows,now});
    if(next!==a&&await saveArticle(env.DB,a,next)){if(next.status==='ready')ready++;if(next.status==='held')held++;}
  }
  return j({inserted,ready,held,published:0});
}
export function makeHandler({authorize=editorAuthorized,clock=()=>new Date().toISOString()}={}){
  return async function handle(request,env){
    try{
      const path=new URL(request.url).pathname;
      if(path==='/system/run')return await systemRun(request,env,clock());
      if(!await authorize(request,env))return response('Accès privé',403);
      if(!allowedOrigin(request,env))return response('Origine non autorisée',403);
      if(path==='/'&&request.method==='GET')return listing(await listArticles(env.DB));
      const match=path.match(/^\/article\/([^/]+)$/);if(!match||!idOk(match[1]))return response('Introuvable',404);
      const a=await getArticle(env.DB,match[1]);if(!a)return response('Introuvable',404);
      if(request.method==='GET')return detail(a,await listRevisions(env.DB,a.id));
      if(request.method!=='POST'||!sameOrigin(request,env)||!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return response('Requête refusée',403);
      const data=new URLSearchParams(await bodyWithin(request,65000)), action=data.get('action'), version=Number(data.get('version'));
      if(version!==a.version)return response('Version périmée. Rechargez la page.',409);
      const content=action==='correct'?{title:data.get('title'),paragraphs:(data.get('body')||'').trim().split(/\r?\n\s*\r?\n/),sources:[a.fact.url]}:undefined;
      let next;try{next=editorAction(a,{action,version,content,actor:'max-wog',now:clock()});}catch{return response('Modification refusée',422);}
      if(!await saveArticle(env.DB,a,next))return response('Version périmée. Rechargez la page.',409);
      return new Response(null,{status:303,headers:{...HEADER,Location:'/article/'+a.id}});
    }catch{return response('Service momentanément indisponible',503);}
  };
}
export default {fetch:makeHandler()};
