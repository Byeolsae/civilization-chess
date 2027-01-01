import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { handleAuth,account } from './auth.js';
import { localPvp } from './local.mjs';
import { roomHandler } from '../api/pvp.ts';

const site='https://civilization-chess.vercel.app';
const request=(query='',cookie='',method='GET',origin=site)=>new Request(site+'/api/auth'+query,{method,headers:{cookie,origin}});
const getCookie=r=>r.headers.get('set-cookie').split(';')[0];
function setup(t){
  const local=localPvp(); t.after(local.close);
  const env={DB:local.store.db,GOOGLE_CLIENT_ID:'g',GOOGLE_CLIENT_SECRET:'gs',DISCORD_CLIENT_ID:'d',DISCORD_CLIENT_SECRET:'ds'};
  return {local,env};
}

async function login(env,p,old=''){
  const start=await handleAuth(request('?start='+p,old,'POST'),env);
  assert.equal(start.status,303);
  const url=new URL(start.headers.get('location'));
  const browser=getCookie(start);
  assert.equal(url.searchParams.get('redirect_uri'),site+'/api/auth?callback='+p);
  assert.equal(url.searchParams.get('scope'),p==='google'?'openid profile':'identify');
  const callback='?callback='+p+'&state='+url.searchParams.get('state')+'&code=test';
  const send=async(endpoint,init)=>{
    if(init.method==='POST'){
      assert.equal(endpoint,p==='google'?'https://oauth2.googleapis.com/token':'https://discord.com/api/oauth2/token');
      const challenge=createHash('sha256').update(init.body.get('code_verifier')).digest('base64url');
      assert.equal(challenge,url.searchParams.get('code_challenge'));
      assert.equal(init.body.get('client_secret'),p==='google'?'gs':'ds');
      return Response.json({access_token:'provider-only'});
    }
    assert.equal(init.headers.Authorization,'Bearer provider-only');
    return Response.json(p==='google'?{sub:'same',name:'Player'}:{id:'same',global_name:'Player'});
  };
  const call=(query,cookie)=>handleAuth(request(query,cookie),env,site,send);
  for(const denial of [await call(callback,''),await call(callback.replace(p,p==='google'?'discord':'google'),browser),
    await call(callback.replace('code=test','error=access_denied'),browser)]){
    assert.ok(denial.headers.get('location').endsWith('#failed'));
  }
  const done=await call(callback,browser+'; '+old);
  assert.ok(done.headers.get('location').endsWith('#ok'));
  assert.match(done.headers.get('set-cookie'),/^__Host-cc-session=.*HttpOnly; SameSite=Lax;.*Secure/);
  assert.ok((await call(callback,browser)).headers.get('location').endsWith('#failed'));
  return getCookie(done);
}

test('Google and Discord OAuth bind state and PKCE to one browser, rotate and expire sessions',async t=>{
  const {env}=setup(t);
  const google=await login(env,'google');
  const user=await account(request('',google),env.DB);
  assert.equal(user.provider,'google');
  const session=await (await handleAuth(request('',google),env)).json();
  assert.equal(session.user.tag,user.id.slice(0,10).toUpperCase());
  assert.equal(session.user.name,'Player');
  assert.ok(!JSON.stringify(session).includes(user.id));
  const other=await login(env,'google',google);
  assert.equal((await account(request('',other),env.DB)).id,user.id);
  assert.equal(await account(request('',google),env.DB),null);
  const discord=await login(env,'discord');
  assert.notEqual((await account(request('',discord),env.DB)).id,user.id);
  assert.equal((await handleAuth(request('?logout=1',discord,'POST','https://invalid.example'),env)).status,403);
  assert.ok(await account(request('',discord),env.DB));
  await handleAuth(request('?logout=1',discord,'POST'),env);
  assert.equal(await account(request('',discord),env.DB),null);
  await env.DB.prepare('UPDATE sessions SET expires=0').run();
  assert.equal(await account(request('',other),env.DB),null);
});

test('guests can play unranked, browser keys cannot queue, verified sessions can match',async t=>{
  const {env,local}=setup(t);
  assert.deepEqual((await (await handleAuth(request(),{DB:env.DB})).json()).providers,[]);
  const server=createServer(roomHandler(local.store,local.queue,local.resolve));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)); t.after(()=>server.close());
  const post=async(token,body,cookie='')=>{
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/pvp',{method:'POST',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+token.repeat(64),'X-Rank-Key':token.repeat(64),cookie},
      body:JSON.stringify(body)});
    assert.equal(response.status,200);
    return response.json();
  };
  const start={kind:'queue',action:'start'};
  assert.equal((await post('a',start)).status,'identity');
  const created=await post('a',{kind:'create'});
  const joined=await post('b',{kind:'join',room:created.room.id});
  assert.equal(joined.room.ranked,false);
  const cookies=await Promise.all(['google','discord'].map(async p=>(await login(env,p)).replace('__Host-','')));
  assert.equal((await post('c',start,cookies[0])).status,'waiting');
  assert.equal((await post('d',start,cookies[0])).status,'duplicate');
  assert.equal((await post('d',start,cookies[1])).room.ranked,true);
});
