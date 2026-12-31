// Déploie uniquement le Worker dédié du compte Pages. Pas de secret dans GitHub.
// L'audience n'est pas un secret: elle identifie l'application Access à politique individuelle.
import {readFile} from 'node:fs/promises';
const cfg=JSON.parse(await readFile('config/editorial-access.json','utf8'));
if(!cfg.enabled){console.log('Accès éditorial non activé; aucun déploiement.');process.exit(0);}
if(cfg.origin!=='https://redaction.actualites.fr'||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(cfg.issuer)||!/^\w{64}$/.test(cfg.audience))throw Error('Configuration Access dédiée invalide');
const token=process.env.CLOUDFLARE_API_TOKEN;
if(!token)throw Error('Jeton Cloudflare absent');
const account='02e01f5b7cc77c08edc2e377d371e50d',script='actualites-editorial';
async function cf(path,method='GET',body){
 const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+path,{method,headers:{Authorization:'Bearer '+token,...(body instanceof FormData?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body),signal:AbortSignal.timeout(40000)});
 const v=await r.json();if(!r.ok||!v.success)throw Error('CF '+method+' '+r.status+' '+(v.errors||[]).map(e=>e.code).join(','));return v.result;
}
const project=await cf('/pages/projects/actualites-fr');if(project?.name!=='actualites-fr')throw Error('Compte Pages inattendu');
const db=(await cf('/d1/database?name=actualites-fr-editorial')).filter(x=>x.name==='actualites-fr-editorial');
if(db.length!==1||!db[0].uuid)throw Error('D1 éditoriale non confirmée');
const sub=await cf('/workers/subdomain');
if(!/^[a-z0-9-]+$/.test(sub?.subdomain||''))throw Error('Sous-domaine Workers existant non identifié');
const origin='https://'+script+'.'+sub.subdomain+'.workers.dev';
const files=['worker/editorial/index.mjs','worker/editorial/auth.mjs','worker/editorial/store.mjs','lib/editorial.mjs'];
const meta={main_module:files[0],compatibility_date:'2026-12-01',compatibility_flags:['nodejs_compat'],
 bindings:[{type:'d1',name:'DB',id:db[0].uuid},...Object.entries({EDITOR_ORIGIN:cfg.origin,EDITOR_INTERNAL_ORIGIN:origin,ACCESS_ISSUER:cfg.issuer,ACCESS_AUD:cfg.audience,ACCESS_DEDICATED_POLICY:'true'}).map(([name,text])=>({type:'plain_text',name,text}))]};
const form=new FormData();form.append('metadata',new Blob([JSON.stringify(meta)],{type:'application/json'}));
for(const file of files)form.append(file,new Blob([await readFile(file)],{type:'application/javascript+module'}),file);
await cf('/workers/scripts/'+script,'PUT',form);
await cf('/workers/scripts/'+script+'/subdomain','POST',{enabled:true,previews_enabled:false});
// Aucun appel authentifié de test; on vérifie l'absence de fuite de données.
for(let i=0;i<8;i++){
 const response=await fetch(origin+'/',{redirect:'manual',signal:AbortSignal.timeout(10000)}).catch(()=>null);
 if(response?.status===403&&response.headers.get('cache-control')?.includes('no-store')&&response.headers.get('x-robots-tag')?.includes('noindex')){
  console.log(JSON.stringify({backend:origin,anonymousDenied:true,previewDisabled:true,publication:false}));process.exit(0);
 }
 await new Promise(r=>setTimeout(r,3000));
}
throw Error('Refus anonyme non vérifié');
