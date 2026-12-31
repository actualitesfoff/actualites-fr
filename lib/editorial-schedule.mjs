// Adaptateur en lecture seule de la branche donnees. Aucune publication, aucune
// écriture publique. Les lignes multi-opérations sont écartées plutôt qu'agrégées.
import { checkedFact, draftFromEvidence, editorialWindows, releaseDecision } from './editorial.mjs';
import { sansRemplacees, normalizeInsiderRow } from './form4.mjs';
const DAY=86400000, HOUR=3600000;
const dayAt=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
export function evidenceRows(state, status, now){
  const t=Date.parse(now), observed=Date.parse(status?.lastAttempt);
  if(state?.version!==1||!state.insiders||!Number.isFinite(t)||!Number.isFinite(observed)||observed>t||t-observed>3*HOUR||status.ok!==true) return null;
  const healthy=new Set(['sec','amf'].filter(s=>{
    const v=status.sources?.[s], last=Date.parse(v?.lastSuccess);
    return v?.status==='ok'&&Number.isFinite(last)&&last<=t&&t-last<=3*HOUR;
  }));
  if(!healthy.size)return null;
  const normalized=sansRemplacees(Object.values(state.insiders).map(r=>normalizeInsiderRow({...r})));
  const recent=normalized.filter(r=>healthy.has(r.source)&&r.status==='official_filing'&&r.filingDate&&
    t-Date.parse(r.filingDate+'T00:00:00Z')>=0&&t-Date.parse(r.filingDate+'T00:00:00Z')<2*DAY);
  // Toute déclaration à plusieurs lignes, même celles non classées achat/vente, est exclue.
  const counts=new Map();
  for(const r of recent){const key=r.source+':'+r.accession;counts.set(key,(counts.get(key)||0)+1);}
  return recent.filter(r=>counts.get(r.source+':'+r.accession)===1&&checkedFact(r));
}
export function planCycle({rows,existing,now}){
  if(rows===null)return {drafts:[],changes:[],reason:'collecte indisponible ou ancienne'};
  const day=dayAt(now), windows=editorialWindows(day);
  const drafts=[];
  for(let slot=0;slot<3;slot++){
    const limit=3-existing.filter(a=>a.releaseAt===windows[slot].release).length;
    if(limit>0)drafts.push(...draftFromEvidence({rows,existing:[...existing,...drafts],day,slot,now,limit}));
  }
  const changes=[];
  // La décision de préparer la publication ne vaut jamais publication.
  for(const a of existing){
    if(!['scheduled','correction-ready'].includes(a.status))continue;
    const source=a.fact.url.includes('sec.gov/')?'sec':'amf';
    // Si la source spécifique n'a pas répondu, attendre le prochain contrôle.
    if(!rows.some(r=>r.source===source))continue;
    const next=releaseDecision(a,{rows,now});
    if(next!==a)changes.push({previous:a,next});
  }
  return {drafts,changes,reason:null};
}
