import { randomBytes, createHash } from 'node:crypto';

const providers={
  google:{
    authorize:'https://accounts.google.com/o/oauth2/v2/auth',
    token:'https://oauth2.googleapis.com/token',
    user:'https://openidconnect.googleapis.com/v1/userinfo',
    scope:'openid profile'
  },
  discord:{
    authorize:'https://discord.com/oauth2/authorize',
    token:'https://discord.com/api/oauth2/token',
    user:'https://discord.com/api/v10/users/@me',
    scope:'identify'
  }
};
const random=()=>randomBytes(32).toString('hex');
const hash=value=>createHash('sha256').update(value).digest('hex');
const sessionSeconds=14*86400;
const production='https://civilization-chess.vercel.app';

function cookieName(site,name){
  return (site.startsWith('https:')?'__Host-':'')+'cc-'+name;
}
function readCookie(request,site,name){
  const prefix=cookieName(site,name)+'=';
  const s=request.headers.get('cookie')?.split(';').map(c=>c.trim()).find(c=>c.startsWith(prefix))?.slice(prefix.length);
  return /^[a-f0-9]{64}$/.test(s??'')?s:null;
}
function cookie(site,name,value,age){
  return cookieName(site,name)+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+
    (site.startsWith('https:')?'; Secure':'');
}
export async function account(req,db,site=production){
  const token=readCookie(req,site,'session');
  if(!token)return null;
  return db.prepare(`SELECT a.id, a.provider, a.display_name AS name FROM sessions s
    JOIN accounts a ON a.id=s.account WHERE s.digest=? AND s.expires>?`).bind(hash(token),Date.now()).first();
}

export async function handleAuth(req,env,site=production,send=fetch){
  const db=env.DB;
  const params=new URL(req.url).searchParams;
  const headers=new Headers({'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
  const redirect=location=>{headers.set('Location',location);return new Response(null,{status:303,headers});};
  const json=(data,status=200)=>Response.json(data,{headers,status});
  const result=ok=>redirect(site+'/auth-result.html#'+(ok?'ok':'failed'));
  const ready=p=>!!(env[p.toUpperCase()+'_CLIENT_ID']&&env[p.toUpperCase()+'_CLIENT_SECRET']);
  const start=params.get('start'),callback=params.get('callback');
  if(req.method==='POST' && req.headers.get('origin')!==site)return json({},403);
  if(req.method==='POST'&&params.has('logout')){
    const token=readCookie(req,site,'session');
    if(token)await db.prepare('DELETE FROM sessions WHERE digest=?').bind(hash(token)).run();
    headers.set('Set-Cookie',cookie(site,'session','',0));
    return json({ok:true});
  }
  if(req.method==='GET'&&!callback){
    const user=await account(req,db,site);
    return json({providers:Object.keys(providers).filter(ready),user:user?
      {name:user.name,provider:user.provider,tag:user.id.slice(0,10).toUpperCase()}:null});
  }
  const p=req.method==='POST'?start:callback;
  if(!p||!Object.hasOwn(providers,p)||!ready(p))return result(false);
  const config=providers[p];
  const client_id=env[p.toUpperCase()+'_CLIENT_ID'];
  const redirect_uri=site+'/api/auth?callback='+p;
  if(req.method==='POST'){
    const state=random(),verifier=random();
    await db.prepare('INSERT INTO oauth_pending VALUES(?,?,?,?)')
      .bind(hash(state),hash(verifier),p,Date.now()+600000).run();
    headers.set('Set-Cookie',cookie(site,'login',verifier,600));
    const query=new URLSearchParams({client_id,redirect_uri,response_type:'code',scope:config.scope,state,
      code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')});
    return redirect(config.authorize+'?'+query);
  }
  const verifier=readCookie(req,site,'login'),state=params.get('state'),code=params.get('code');
  if(!verifier||!state||!code||params.has('error'))return result(false);
  const used=await db.prepare(`DELETE FROM oauth_pending
    WHERE state_hash=? AND browser_hash=? AND provider=? AND expires>? RETURNING provider`)
    .bind(hash(state),hash(verifier),p,Date.now()).first();
  if(!used)return result(false);
  try{
    const token=await send(config.token,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({client_id,client_secret:env[p.toUpperCase()+'_CLIENT_SECRET'],
        redirect_uri,grant_type:'authorization_code',code,code_verifier:verifier})});
    if(!token.ok)return result(false);
    const {access_token}=await token.json();
    if(!access_token)return result(false);
    const profile=await send(config.user,{headers:{Authorization:'Bearer '+access_token},
      redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!profile.ok)return result(false);
    const info=await profile.json();
    const subject=p==='google'?info.sub:info.id;
    if(typeof subject!=='string'||!subject)return result(false);
    const name=String(info.global_name||info.username||info.name||'Player').trim().slice(0,24);
    const user=await db.prepare(`INSERT INTO accounts VALUES(?,?,?,?)
      ON CONFLICT(subject_hash) DO UPDATE SET display_name=excluded.display_name RETURNING id`)
      .bind(random(),p,hash(p+':'+subject),name).first();
    const session=random(),previous=readCookie(req,site,'session');
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE digest=?').bind(hash(previous??'')),
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(hash(session),user.id,Date.now()+sessionSeconds*1000)
    ]);
    headers.set('Set-Cookie',cookie(site,'session',session,sessionSeconds));
    return result(true);
  }catch{return result(false);}
}
