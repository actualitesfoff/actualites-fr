import {readFile} from 'node:fs/promises';
import {evidenceRows,planCycle} from '../lib/editorial-schedule.mjs';
const ACCOUNT='02e01f5b7cc77c08edc2e377d371e50d', NAME='actualites-fr-editorial';
const token=process.env.CLOUDFLARE_API_TOKEN;
const probe=process.argv.includes('--probe');
const dir=process.argv[2]||'data';
const now=new Date().toISOString();
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const rows=evidenceRows(await read(dir+'/state/records.json'),await read(dir+'/public/status.json'),now);
if(!token) throw Error('Jeton Cloudflare de production absent');
async function cf(path,method='GET',body){
  const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+ACCOUNT+path,{
    method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const data=await r.json();
  if(!r.ok||!data.success)throw Error('Cloudflare D1 '+method+' HTTP '+r.status+' ('+(data.errors||[]).map(e=>e.code).join(',')+')');
  return data.result;
}
const project=await cf('/pages/projects/actualites-fr');
if(project?.name!=='actualites-fr')throw Error('Compte de production non confirmé');
const matches=await cf('/d1/database?name='+NAME);
let db=matches.find(x=>x.name===NAME);
if(!db)db=await cf('/d1/database','POST',{name:NAME,jurisdiction:'eu'});
if(!db?.uuid)throw Error('Base éditoriale non identifiée');
const query=async (sql,params=[])=>{
  const result=await cf('/d1/database/'+db.uuid+'/query','POST',{sql,params:params.map(String)});
  if(!Array.isArray(result)||result.some(x=>x.success!==true))throw Error('Écriture ou lecture D1 refusée');
  return result[0];
};
// Une instruction SQL par requête; blocs CREATE TRIGGER conservés intégralement.
const schema=(await readFile(new URL('../worker/editorial/schema.sql',import.meta.url),'utf8')).replace(/^--.*$/gm,'');
const statements=schema.match(/CREATE TRIGGER[\s\S]*?END;|CREATE (?:TABLE|INDEX)[\s\S]*?;/g)||[];
if(statements.length!==8)throw Error('Schéma inattendu');
for(const sql of statements)await query(sql);
const existing=(await query('SELECT document FROM editorial_articles ORDER BY release_at DESC LIMIT 200')).results.map(r=>JSON.parse(r.document));
const result=planCycle({rows,existing,now});
let inserted=0,changed=0;
if(!probe){
  for(const a of result.drafts)inserted+=(await query('INSERT INTO editorial_articles(id,version,status,release_at,document) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING',[a.id,a.version,a.status,a.releaseAt,JSON.stringify(a)])).meta.changes;
  for(const {previous:a,next:b} of result.changes)changed+=(await query('UPDATE editorial_articles SET version=?,status=?,release_at=?,document=? WHERE id=? AND version=?',[b.version,b.status,b.releaseAt,JSON.stringify(b),a.id,a.version])).meta.changes;
}
// Aucun document ni identité de relecteur dans les logs, résumés ou artefacts.
console.log(JSON.stringify({mode:probe?'probe':'schedule',sourceFresh:rows!==null,eligibleRows:rows?.length??0,drafts:inserted,decisions:changed,published:0,privateStore:true,reason:result.reason}));
