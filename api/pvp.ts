import {readPhoto,savePhoto} from '../server/profilePhotos.js';
import { profileName } from '../src/profileName.js';
import { publicLadder } from '../server/ranking.js';
import { cloudApi } from '../src/onlineEndpoint.js';
import type { IncomingMessage,ServerResponse } from 'node:http';
import { settleClock,commandRoom,createRoom,getRoom,joinRoom,publicRoom,seat,RoomError,tokenHash,checkedToken,type RoomStore } from '../server/rooms.js';
import { productionStore,RedisRoomStore,StorageError } from '../server/roomStore.js';
type QueueHandler=(player:string|undefined,token:string,action:string,now:number,options:{region?:unknown;expand?:unknown})=>Promise<unknown>;
export function roomHandler(injected?:RoomStore,queue?:QueueHandler){return async(req:IncomingMessage&{body?:unknown},res:ServerResponse)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
 const send=(status:number,data:unknown)=>{res.statusCode=status;res.end(JSON.stringify(data));};
 try{
 const url=new URL(req.url??'/api/pvp','http://localhost');const store=injected??productionStore();
 if(req.method==='GET' && url.searchParams.get('health')==='redis'){
   const connected=store instanceof RedisRoomStore && await store.command(['PING'])==='PONG';
   send(connected?200:503,{configured:store instanceof RedisRoomStore,connected});return;
 }
 if(req.method==='GET'&&url.searchParams.has('health')){send(200,{configured:!!store});return;}
 if(!store)throw new RoomError(503,'온라인 서버 준비 중입니다. 방 저장소 연결 후 이용할 수 있어요.');
 if(!['GET','POST'].includes(req.method??''))throw new RoomError(405,'지원하지 않는 요청입니다.');
 const origin=req.headers.origin;if(origin&&new URL(origin).host!==req.headers.host)throw new RoomError(403,'다른 사이트에서는 요청할 수 없습니다.');
 if(req.method==='GET'&&url.searchParams.has('photo')){
   if(!('getPhoto' in store)){send(503,{});return;}
   const image=await readPhoto(store,url.searchParams.get('photo')!);
   if(!image){send(404,{});return;}
   res.setHeader('Content-Type','image/webp');res.setHeader('X-Content-Type-Options','nosniff');res.end(image);return;
 }
 const token=(req.headers.authorization??'').replace(/^Bearer /,'');checkedToken(token);
 if(store instanceof RedisRoomStore){const ip=String(req.headers['x-forwarded-for']??'unknown').split(',')[0];await store.rate(tokenHash(ip),240);}
 if(req.method==='GET' && url.searchParams.has('ladder')){
   const id=tokenHash('ladder:'+token);
   send(200,publicLadder(id,await store.leaderboard(id)));return;
 }
 if(req.method==='GET'){const room=await getRoom(store,url.searchParams.get('room')??'');const color=seat(room,token);const now=Date.now();send(200,{room:publicRoom(await settleClock(store,room,now),now),color});return;}
 let raw=req.body;
 if(raw===undefined){const chunks:Buffer[]=[];let size=0;for await(const chunk of req){const b=Buffer.from(chunk);size+=b.length;if(size>12000)throw new RoomError(413,'요청이 너무 큽니다.');chunks.push(b);}raw=Buffer.concat(chunks).toString();}
 const body=typeof raw==='string'?JSON.parse(raw):raw as any;
 if(!body||JSON.stringify(body).length>12000)throw new RoomError(400,'잘못된 요청입니다.');
 if(store instanceof RedisRoomStore&&['create','join'].includes(body.kind))await store.rate('entry:'+tokenHash(String(req.headers['x-forwarded-for']??'unknown')),20);
 if(body.kind==='photo'){
   if(!('setPhoto' in store)){send(503,{});return;}
   const {status,photo}=await savePhoto(store,tokenHash('ladder:'+token),body.image);
   send(status,{photo});return;
 }
 if(body.kind==='profile'){
   if(!("setProfileName" in store)||!store.setProfileName){send(503,{});return;}
   const name=profileName(body.name);
   if(name===null){send(400,{});return;}
   await store.setProfileName(tokenHash('ladder:'+token),name);
   send(200,{name});return;
 }
 const key=req.headers['x-rank-key'];
 const identity=typeof key==='string' && /^[a-f0-9]{64}$/.test(key)?tokenHash('ladder:'+key):undefined;
 if(body.kind==='queue'&&queue){send(200,await queue(identity,token,body.action,Date.now(),{region:body.region,expand:body.expand}));return;}
 const room=body.kind==='create'?await createRoom(store,token,Date.now(),identity):body.kind==='join'?await joinRoom(store,body.room,token,Date.now(),identity):await commandRoom(store,body.room,token,body.revision,body.requestId,body.command);
 send(200,{room:publicRoom(room),color:seat(room,token)});
 }catch(error){
   if(error instanceof StorageError){send(503,{error:error.message,storage:error.reason});return;}
   if(error instanceof RoomError)send(error.status,{error:error.message});else send(400,{error:'요청을 처리하지 못했습니다. 최신 상태를 확인하고 다시 시도하세요.'});}
};}
// Keep older clients on the same ladder. Never switch stores on a transient error.
const legacy=roomHandler();
export default async function pvp(req:IncomingMessage & {body?:unknown},res:ServerResponse){
 if(process.env.VERCEL_ENV!=='production'||process.env.PVP_BACKEND==='redis')return legacy(req,res);
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type','application/json; charset=utf-8');
 const origin=req.headers.origin;
 if(origin && origin!=='https://'+req.headers.host){res.statusCode=403;res.end('{}');return;}
 if(req.method!=='GET'&&req.method!=='POST'){res.statusCode=405;res.end('{}');return;}
 const headers=new Headers({'Content-Type':'application/json'});
 for(const key of ['authorization','x-rank-key']){
   const value=req.headers[key];
   if(typeof value==='string')headers.set(key,value);
 }
 try{
   const query=new URL(req.url??'/api/pvp','https://localhost').search;
   const body=req.method==='POST'?(typeof req.body==='string'?req.body:JSON.stringify(req.body)):undefined;
   if(body&&Buffer.byteLength(body)>12000){res.statusCode=413;res.end('{}');return;}
   const response=await fetch(cloudApi+query,{method:req.method,headers,body,redirect:'error',signal:AbortSignal.timeout(10000)});
   res.statusCode=response.status;res.end(await response.text());
 }catch{res.statusCode=503;res.end(JSON.stringify({error:'온라인 저장소에 연결하지 못했습니다.'}));}
}
