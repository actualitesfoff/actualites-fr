// Relais dédié au sous-domaine rédactionnel, jamais au Worker public.
// Le secret d'identité reste dans Cloudflare; rien dans les logs ni GitHub.
import {editorAuthorized} from './auth.mjs';
const HEADER={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
const denied=(status=403)=>new Response('Accès privé', {status,headers:HEADER});
export function makeProxy({authorize=editorAuthorized,fetcher=fetch}={}){
  return async (request,env)=>{
    try{
      const u=new URL(request.url), path=u.pathname;
      if(u.origin!==env.EDITOR_ORIGIN||!env.EDITOR_EMAIL||!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(env.EDITOR_BACKEND||''))return denied();
      if(!(path==='/'||/^\/article\/declaration-[a-f0-9]{24}$/.test(path))||u.search)return denied(404);
      if(!['GET','POST'].includes(request.method))return denied(405);
      if(!await authorize(request,env))return denied();
      if(request.method==='POST'&&(request.headers.get('Origin')!==env.EDITOR_ORIGIN||
        !request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')))return denied();
      const token=request.headers.get('Cf-Access-Jwt-Assertion');if(!token)return denied();
      const headers=new Headers({'X-Editorial-Access-Assertion':token});
      for(const h of ['Origin','Content-Type'])if(request.headers.has(h))headers.set(h,request.headers.get(h));
      const upstream=await fetcher(env.EDITOR_BACKEND+path,{method:request.method,headers,body:request.method==='POST'?request.body:null,redirect:'manual',signal:AbortSignal.timeout(10000)});
      const result=new Headers(HEADER);
      for(const h of ['Content-Type','Content-Security-Policy','Referrer-Policy'])if(upstream.headers.has(h))result.set(h,upstream.headers.get(h));
      if(upstream.status===303){const location=upstream.headers.get('Location');if(!/^\/article\/declaration-[a-f0-9]{24}$/.test(location||''))return denied(502);result.set('Location',location);}
      else if(upstream.status>=300&&upstream.status<400)return denied(502);
      return new Response(upstream.body,{status:upstream.status,headers:result});
    }catch{return denied(503);}
  };
}
export default {fetch:makeProxy()};
