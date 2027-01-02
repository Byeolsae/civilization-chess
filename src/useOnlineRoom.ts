import {restartSearch} from './useRankQueue';
import { rankHeaders } from './rankClient';
import { api, cloudApi } from './onlineEndpoint';
import { isRegion,type Region } from './regions';
import { useCallback,useEffect,useRef,useState } from 'react';
import type { RoomCommand,RoomSession,RoomView } from './onlineProtocol';
const KEY='civilization-chess.online.session.v1';
function readSession():RoomSession|null{try{const s=JSON.parse(sessionStorage.getItem(KEY)??'null');return s&&/^[A-F0-9]{8}$/.test(s.id)&&/^[a-f0-9]{64}$/.test(s.token)&&['w','b'].includes(s.color)?s:null;}catch{return null;}}
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
export function useOnlineRoom(){
 const [session,setSession]=useState<RoomSession|null>(readSession),[room,setRoom]=useState<RoomView|null>(null);
 const [configured,setConfigured]=useState<boolean|null>(null),[networkError,setNetworkError]=useState(''),[error,setError]=useState(''),[connected,setConnected]=useState(false),[busy,setBusy]=useState(false);
 const current=useRef(session),latest=useRef(room),sending=useRef(false);current.current=session;latest.current=room;
 const accept=useCallback((value:RoomView,color?:'w'|'b')=>{if(latest.current?.id===value.id&&(latest.current.revision>value.revision||(latest.current.revision===value.revision&&latest.current.serverTime>value.serverTime)))return;if(color)setSession(previous=>{if(!previous||previous.id!==value.id||previous.color===color)return previous;const next={...previous,color};sessionStorage.setItem(KEY,JSON.stringify(next));return next;});setRoom(previous=>previous&&previous.id===value.id&&previous.revision>value.revision?previous:value);setConnected(true);},[]);
 const refreshRoom=useCallback(async(s:RoomSession)=>{
   const response=await fetch(api+'?room='+s.id,{headers:{Authorization:'Bearer '+s.token},cache:'no-store',signal:AbortSignal.timeout(8000)});
   const data=await response.json();
   if(!response.ok)throw Error(data.error??'서버 연결 실패');
   return data;
 },[]);
 const [ping,setPing]=useState<number|null>(null);
 const [notice,setNotice]=useState<'left'|'search'|null>(null);
 const [detectedRegion,setDetectedRegion]=useState<Region>();
 useEffect(()=>{fetch(api+'?health=1').then(r=>r.json()).then(d=>{
   setConfigured(d.configured===true);
   setDetectedRegion(isRegion(d.region)?d.region:'east');
 }).catch(()=>setConfigured(false));},[]);
 useEffect(()=>{
  if(!session)return;let cancelled=false,timer:ReturnType<typeof setTimeout>;
  setPing(null);
  const poll=async()=>{try{const start=performance.now();const d=await refreshRoom(session);if(!cancelled){setPing(Math.round(performance.now()-start));accept(d.room,d.color);setNetworkError('');}}catch(e){if(!cancelled){setConnected(false);setNetworkError(e instanceof Error?e.message:'서버 연결 실패');}}finally{if(!cancelled && (api!==cloudApi || attempts>0))timer=setTimeout(poll,document.hidden?3000:latest.current?.variant?.duelMs!==undefined?350:1000);}};
  if(api!==cloudApi){void poll();return()=>{cancelled=true;clearTimeout(timer);};}
  let socket:WebSocket|undefined, retry:ReturnType<typeof setTimeout>, sync:ReturnType<typeof setTimeout>;
  let attempts=0, received=0;
  const connect=()=>{
    if(cancelled)return;
    const ws=new WebSocket(api.replace('https:','wss:')+'?room='+session.id);
    socket=ws;
    received=Date.now();
    let pingAt=0;
    ws.onopen=()=>ws.send(session.token);
    ws.onmessage=event=>{
      if(cancelled||socket!==ws)return;
      const data=JSON.parse(event.data);
      if(data.pong){
        if(pingAt)setPing(Math.round(performance.now()-pingAt));
        return;
      }
      if(data.room?.id!==session.id)return;
      received=Date.now();attempts=0;
      clearTimeout(timer);
      accept(data.room,data.color);setNetworkError('');
    };
    const refresh=()=>{
      if(cancelled||socket!==ws)return;
      if(Date.now()-received>45000){ws.close();return;}
      if(ws.readyState===WebSocket.OPEN && (!pingAt||performance.now()-pingAt>=5000)){
        pingAt=performance.now();ws.send('ping');
      }
      const room=latest.current;
      const delay=document.hidden?10000:room?.variant?.duelMs!==undefined?350:
        room?.quiz||room?.variant?.clocks?1000:room?.variant&&!room.resigned?5000:25000;
      if(ws.readyState===WebSocket.OPEN && Date.now()-received>=delay)ws.send('sync');
      sync=setTimeout(refresh,350);
    };
    refresh();
    ws.onclose=()=>{
      if(cancelled||socket!==ws)return;
      clearTimeout(sync);setPing(null);setConnected(false);
      if(attempts===0)void poll();
      retry=setTimeout(connect,Math.min(30000,1000*2**attempts++));
    };
  };
  // Recover a missed broadcast immediately when the browser wakes up.
  const resume=()=>{
    if(document.hidden)return;
    if(socket?.readyState===WebSocket.OPEN)socket.send('sync');
    else if(!socket||socket.readyState===WebSocket.CLOSED){clearTimeout(retry);connect();}
  };
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',resume);
  window.addEventListener('pageshow',resume);
  connect();
  return()=>{
    cancelled=true;clearTimeout(timer);clearTimeout(retry);clearTimeout(sync);socket?.close();
    document.removeEventListener('visibilitychange',resume);
    window.removeEventListener('online',resume);
    window.removeEventListener('pageshow',resume);
  };
 },[session,accept,refreshRoom]);
 const enterMatch=(secret:string,value:RoomView,color:'w'|'b')=>{
   setNotice(null);
   const next={id:value.id,token:secret,color};
   sessionStorage.setItem(KEY,JSON.stringify(next));
   setError('');setNetworkError('');setSession(next);accept(value,color);
 };
 const enter=async(kind:'create'|'join',id='')=>{
  if(sending.current)return;setNotice(null);sending.current=true;setBusy(true);setError('');const secret=token();
  try{const r=await fetch(api,{method:'POST',headers:{...rankHeaders(),'Content-Type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify({kind,room:id.trim().toUpperCase()}),signal:AbortSignal.timeout(12000)});const d=await r.json();if(!r.ok)throw Error(d.error??'방 입장 실패');const next={id:d.room.id,token:secret,color:d.color} as RoomSession;sessionStorage.setItem(KEY,JSON.stringify(next));setSession(next);accept(d.room,d.color);}
  catch(e){setError(e instanceof Error?e.message:'방 입장 실패');}finally{sending.current=false;setBusy(false);}
 };
 const send=useCallback(async(command:RoomCommand)=>{
  const s=current.current,r=latest.current;if(!s||!r||sending.current)return false;
  sending.current=true;setBusy(true);setError('');
  const body=JSON.stringify({room:s.id,revision:r.revision,requestId:crypto.randomUUID(),command});
  try{
   // Network retry uses the same request ID, so a lost response cannot apply twice.
   let response:Response;try{response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.token},body,signal:AbortSignal.timeout(10000)});}catch{response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.token},body,signal:AbortSignal.timeout(10000)});}
   const d=await response.json();
   // A concurrent resignation can win the revision race against a local move.
   if(response.status===409 && current.current?.token===s.token){
     const snapshot=await refreshRoom(s);
     if(current.current?.token!==s.token)return false;
     accept(snapshot.room,snapshot.color);
     if(snapshot.room.resigned && !r.resigned)return false;
     if(command.kind==='answer'&&!snapshot.room.quiz)return true;
     if(command.kind==='leave'&&snapshot.room.closedBy)return true;
   }
   if(!response.ok)throw Error(d.error??'행동 전송 실패');
   if(current.current?.token===s.token)accept(d.room,d.color);
   return true;
  }catch(e){setError(e instanceof Error?e.message:'행동 전송 실패');return false;}finally{sending.current=false;setBusy(false);}
 },[accept,refreshRoom]);
 const leave=()=>{sessionStorage.removeItem(KEY);setSession(null);setRoom(null);setConnected(false);setError('');setNetworkError('');const url=new URL(location.href);url.searchParams.delete('room');history.replaceState(null,'',url);};
 useEffect(()=>{
   if(!session||!room?.closedBy||room.id!==session.id||(room.joined&&room.variant)||busy)return;
   if(room.closedBy!==session.color)setNotice(room.automatched&&restartSearch()?'search':'left');
   leave();
 },[room,session,busy]);
 return {ping,notice,session,room,configured,detectedRegion,error:error||networkError,connected,busy,enter,enterMatch,send,leave};
}
export type OnlineController=ReturnType<typeof useOnlineRoom>;
