// Access tokens are signed by the configured team. Never use an unverified email header.
import { timingSafeEqual } from 'node:crypto';
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const json=s=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(s)));
export async function editorAuthorized(request,env,{fetcher=fetch,now=Date.now()}={}){
  try{
    const issuer=env.ACCESS_ISSUER, audience=env.ACCESS_AUD, email=env.EDITOR_EMAIL;
    if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer||'')||!audience||(!email&&env.ACCESS_DEDICATED_POLICY!=='true'))return false;
    // Le relais inter-comptes transmet la même assertion signée, pas un en-tête d'identité.
    const token=request.headers.get(env.EDITOR_INTERNAL_ORIGIN?'X-Editorial-Access-Assertion':'Cf-Access-Jwt-Assertion');
    if(!token||token.length>8192||!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))return false;
    const [head,body,sig]=token.split('.');
    const h=json(head), p=json(body), t=Math.floor(now/1000);
    if(h.alg!=='RS256'||typeof h.kid!=='string'||p.iss!==issuer||!Array.isArray(p.aud)||!p.aud.includes(audience)||
      p.type!=='app'||typeof p.email!=='string'||!p.email.trim()||(email&&p.email.toLowerCase()!==email.toLowerCase())||typeof p.sub!=='string'||!p.sub||
      !Number.isInteger(p.exp)||p.exp<=t||!Number.isInteger(p.iat)||p.iat>t+30||
      !Number.isInteger(p.nbf)||p.nbf>t+30)return false;
    const res=await fetcher(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!res.ok)return false;
    const keys=(await res.json()).keys;
    if(!Array.isArray(keys))return false;
    const matching=keys.filter(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));
    if(matching.length!==1)return false;
    const key=await crypto.subtle.importKey('jwk',matching[0],{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(sig),new TextEncoder().encode(head+'.'+body));
  }catch{return false;}
}
export function machineAuthorized(request,env){
  const supplied=request.headers.get('Authorization')||'', secret=env.EDITORIAL_MACHINE_TOKEN;
  if(typeof secret!=='string'||secret.length<43||supplied.length!==secret.length+7)return false;
  const a=Buffer.from(supplied), b=Buffer.from('Bearer '+secret);
  return a.length===b.length&&timingSafeEqual(a,b);
}
