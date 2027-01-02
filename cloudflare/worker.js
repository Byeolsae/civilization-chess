import { RoomLifecycle } from './lifecycle.js';
import {readPhoto,savePhoto} from '../server/profilePhotos.js';
import { profileName } from '../src/profileName.js';
import { DurableObject } from 'cloudflare:workers';
import { D1Store } from './store.js';
import { matchmaking } from './matchmaking.js';
import { detectRegion, hints, isRegion } from '../src/regions.js';
import { publicLadder } from '../server/ranking.js';
import { checkedToken, tokenHash, seat, createRoom, joinRoom, commandRoom,
  getRoom, publicRoom, RoomError } from '../server/rooms.js';

const origin = 'https://civilization-chess.vercel.app';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Rank-Key',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'no-store'
};
const json = (data,status=200) => Response.json(data,{status,headers});
const busy = () => new RoomError(429,'요청이 많습니다. 잠시 후 다시 시도하세요.');
function failure(error) {
  if (error instanceof RoomError) return json({error:error.message},error.status);
  if (error instanceof SyntaxError) return json({error:'잘못된 요청입니다.'},400);
  console.error(error.name, String(error.message).slice(0,120));
  return json({error:'온라인 저장소에 연결하지 못했습니다.'},503);
}
function auth(req) {
  const token=(req.headers.get('authorization')??'').replace(/^Bearer /,'');
  checkedToken(token);
  return token;
}
function identity(req) {
  const key=req.headers.get('x-rank-key');
  return key && /^[a-f0-9]{64}$/.test(key) ? tokenHash('ladder:'+key) : undefined;
}
function view(room,token) { return {room:publicRoom(room), color:seat(room,token)}; }

export default {
  async scheduled(_,env) {
    await env.DB.prepare('DELETE FROM sessions WHERE expires<=?').bind(Date.now()).run();
    await env.DB.prepare('DELETE FROM oauth_pending WHERE expires<=?').bind(Date.now()).run();
    await env.DB.prepare('DELETE FROM ranked_queue WHERE until_ms <= ?').bind(Date.now()).run();
    await env.DB.prepare('DELETE FROM rooms WHERE expires <= ?').bind(Date.now()).run();
  },
  async fetch(req,env) {
    try {
      const url=new URL(req.url), query=url.searchParams;
      if (url.pathname!=='/api/pvp') return new Response(null,{status:404});
      const from=req.headers.get('Origin');
      if (from && from!==origin && from!==url.origin) return new Response(null,{status:403});
      if (req.method==='OPTIONS') return new Response(null,{status:204,headers});
      if (!['GET','POST'].includes(req.method)) return json({},405);
      const key=req.headers.get('CF-Connecting-IP')??'unknown';
      if (!(await env.API_LIMIT.limit({key})).success) throw busy();
      const store=new D1Store(env.DB);
      const socket=req.headers.get('Upgrade')?.toLowerCase()==='websocket';
      if (!socket && req.method==='GET' && query.has('health')) {
        if (query.get('health')==='d1') await env.DB.prepare('SELECT id FROM rooms LIMIT 1').first();
        return json({configured:true,region:detectRegion(req.cf),storage:'d1',connected:query.get('health')==='d1'?true:undefined});
      }
      if (!socket && req.method==='GET' && query.has('photo')) {
        const image=await readPhoto(store,query.get('photo'));
        return image?new Response(image,{headers:{...headers,'Content-Type':'image/webp','X-Content-Type-Options':'nosniff'}}):json({},404);
      }
      const token=socket ? null : auth(req);
      if (!socket && req.method==='GET' && query.has('ladder')) {
        const id=tokenHash('ladder:'+token);
        return json(publicLadder(id,await store.leaderboard(id)));
      }
      let id=query.get('room');
      if (req.method==='POST') {
        if (Number(req.headers.get('Content-Length')??Infinity)>12000) return json({error:'요청이 너무 큽니다.'},413);
        const body=await req.clone().json();
        if (!body) return json({error:'잘못된 요청입니다.'},400);
        if ((['create','join'].includes(body.kind)||body.kind==='queue'&&body.action==='start') && !(await env.ENTRY_LIMIT.limit({key})).success) throw busy();
        if(body.kind==='photo'){
          if(!(await env.ENTRY_LIMIT.limit({key})).success)throw busy();
          const {status,photo}=await savePhoto(store,tokenHash('ladder:'+token),body.image);
          return json({photo},status);
        }
        if(body.kind==='profile'){
          if(!(await env.ENTRY_LIMIT.limit({key})).success)throw busy();
          const name=profileName(body.name);
          if(name===null)return json({},400);
          await store.setProfileName(tokenHash('ladder:'+token),name);
          return json({name});
        }
        if (body.kind==='queue') {
          const result=await matchmaking(store,identity(req),token,body.action,Date.now(),{
            region:isRegion(body.region)?body.region:detectRegion(req.cf),expand:body.expand
          });
          // Place the object before either client gets its code. Later calls
          // resolve to the same object regardless of which player connects.
          if (result.status==='matched' && isRegion(result.room.region)) {
            const stub=env.ROOMS.getByName(result.room.id,{locationHint:hints[result.room.region]});
            await stub.fetch('https://room.internal/',{method:'HEAD'});
          }
          return json(result);
        }
        if (body.kind==='create') return json(view(await createRoom(store,token,Date.now(),identity(req)),token));
        id=body.room;
      }
      if (typeof id!=='string'||!/^[A-F0-9]{8}$/.test(id)) return json({error:'방 코드는 8자리입니다.'},400);
      url.searchParams.set('room',id);
      return await env.ROOMS.getByName(id,{locationHint:hints[detectRegion(req.cf)]}).fetch(new Request(url,req));
    } catch (error) { return failure(error); }
  }
};

export class MatchRoom extends DurableObject {
  // Serialize HTTP commands, socket notifications and alarms for this room.
  run(work){
    const task=(this.tail??Promise.resolve()).then(async()=>{
      this.life??=new RoomLifecycle(this.ctx,new D1Store(this.env.DB));
      return work(this.life);
    });
    this.tail=task.catch(()=>{this.life=undefined;});
    return task;
  }
  async fetch(req) {
    if(req.method==='HEAD')return new Response(null,{status:204});
    const id=new URL(req.url).searchParams.get('room');
    if (req.headers.get('Upgrade')?.toLowerCase()==='websocket') {
      const [client,server]=Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({id});
      return new Response(null,{status:101,webSocket:client});
    }
    try{
      const token=auth(req);
      const body=req.method==='GET'?null:await req.json();
      return await this.run(async life=>{
        const store=life.store;
        let room=await life.load(id);
        if(body?.kind==='join'){
          room=await joinRoom(store,id,token,Date.now(),identity(req));
        }else seat(room,token);
        const hash=tokenHash(token);
        if(!room.ended&&!room.closedBy&&(!life.tracker.seen[hash]||room.disconnected?.[hash]||Date.now()-life.tracker.seen[hash]>4000))
          await life.remember(hash,Date.now());
        room=await this.refresh(life,room);
        if(body&&body.kind!=='join'){
          try{
            room=await commandRoom(store,id,token,body.revision,body.requestId,body.command);
          }catch(error){
            if(error.status===409)await this.refresh(life,await getRoom(store,id));
            throw error;
          }
          room=await this.refresh(life,room);
        }
        return json(view(room,token));
      });
    }catch(error){return failure(error);}
  }
  async refresh(life,room,force=false){
    if(room.expiresAt<=Date.now())throw new RoomError(404,'방이 없거나 만료되었습니다.');
    const revision=life.room?.revision;
    const updated=await life.update(room);
    if(force||revision!==updated.revision)this.publish(updated);
    return updated;
  }
  async alarm(){
    return this.run(async life=>{
      const tracker=await this.ctx.storage.get('tracker');
      if(!tracker)return;
      try{
        const room=await getRoom(life.store,tracker.id);
        await life.load(tracker.id);
        await this.refresh(life,room);
      }catch(error){if(error.status!==404)throw error;}
    });
  }
  publish(room){
    const snapshot=publicRoom(room);
    for(const ws of this.ctx.getWebSockets()){
      try{
        const {hash}=ws.deserializeAttachment()??{};
        if(!hash)continue;
        const color=room.seats.w===hash?'w':room.seats.b===hash?'b':null;
        if(!color)ws.close(1008);
        else ws.send(JSON.stringify({room:snapshot,color}));
      }catch{ws.close(1011);}
    }
  }
  async webSocketClose(ws,code,reason){
    const {id,hash}=ws.deserializeAttachment()??{};
    if(ws.readyState!==WebSocket.CLOSED)ws.close(code===1000?1000:1001,reason);
    if(!hash)return;
    await this.run(async life=>{
      const room=await life.load(id);
      if(room.ended||room.closedBy||room.resigned)return;
      if(this.ctx.getWebSockets().some(other=>other!==ws&&other.deserializeAttachment()?.hash===hash))return;
      await life.remember(hash,Date.now()-15000);
      await this.refresh(life,room);
    }).catch(error=>{if(error.status!==404)throw error;});
  }
  webSocketError(ws){return this.webSocketClose(ws,1001,'');}
  async webSocketMessage(ws,message){
    try{
      if(typeof message!=='string'||message.length>64)return ws.close(1008);
      await this.run(async life=>{
        const {id,hash,last}=ws.deserializeAttachment();
        const room=await life.load(id);
        const now=Date.now();
        if(!hash){
          checkedToken(message);
          seat(room,message);
          ws.serializeAttachment({id,hash:tokenHash(message),seenAt:now});
          await this.refresh(life,room,true);
          return;
        }
        if(message==='ping'){
          ws.serializeAttachment({id,hash,last,seenAt:now});
          ws.send(JSON.stringify({pong:true}));
          if(room.disconnected?.[hash])await this.refresh(life,room);
          return;
        }
        if(message!=='sync'||now-last<200)return;
        ws.serializeAttachment({id,hash,last:now,seenAt:now});
        const settled=await this.refresh(life,room);
        if(settled.revision===room.revision){
          const color=room.seats.w===hash?'w':room.seats.b===hash?'b':null;
          if(!color)return ws.close(1008);
          ws.send(JSON.stringify({room:publicRoom(settled),color}));
        }
      });
    }catch(error){ws.close(error instanceof RoomError?1008:1011);}
  }
}
