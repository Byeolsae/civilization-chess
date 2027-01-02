import { useEffect, useRef, useState } from 'react';
import { rankHeaders } from './rankClient';
import { api } from './onlineEndpoint';
import type { RoomView } from './onlineProtocol';
import {isRegion,type Region,type RegionChoice} from './regions';

const key='civilization-chess.queue.v1';
type Wait={elapsed:number;points:number;radius:number|null;region:Region;expand:boolean};
type Match={room:RoomView;color:'w'|'b'};
type Reply=({status:'waiting'}&Wait)|({status:'matched'}&Match)|
  {status:'duplicate'|'expired'|'cancelled'|'identity'};
type Preferences={region:RegionChoice;expand:boolean};
type Ticket={secret:string;cancel:boolean;started:boolean;preferences:Preferences};
const prefKey='civilization-chess.match-region.v1';
function preferences(value?:Partial<Preferences>):Preferences {
  return {region:isRegion(value?.region)?value.region:'auto',expand:value?.expand!==false};
}
function saved():Ticket|null{
  try {
    const data=JSON.parse(sessionStorage.getItem(key)??'null');
    return /^[a-f0-9]{64}$/.test(data?.secret)?{...data,preferences:preferences(data.preferences)}:null;
  }catch{return null;}
}
function newTicket(prefs:Preferences):Ticket{
  const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  return {secret,started:false,cancel:false,preferences:prefs};
}
export function restartSearch(){
  try{
    const prefs=preferences(JSON.parse(localStorage.getItem(prefKey)??'null'));
    sessionStorage.setItem(key,JSON.stringify(newTicket(prefs)));
    return true;
  }catch{return false;}
}
export function hasRankSearch(){return saved()!==null;}

export function useRankQueue(enter:(secret:string,room:RoomView,color:'w'|'b')=>void){
  const [ticket,setTicket]=useState<Ticket|null>(saved);
  const [prefs,setPrefs]=useState<Preferences>(()=>{
    if(ticket)return ticket.preferences;
    try{return preferences(JSON.parse(localStorage.getItem(prefKey)??'null'));}
    catch{return preferences();}
  });
  function configure(change:Partial<Preferences>){
    if(ticket)return;
    const next=preferences({...prefs,...change});
    setPrefs(next);
    try{localStorage.setItem(prefKey,JSON.stringify(next));}catch{/* Keep this session's selection. */}
  }
  const [waiting,setWaiting]=useState<Wait>();
  const [error,setError]=useState('');
  const [cancelling,setCancelling]=useState(!!ticket?.cancel);
  const [seconds,setSeconds]=useState(0);
  const callback=useRef(enter);callback.current=enter;
  const wake=useRef(()=>{});
  useEffect(()=>{
    if(!ticket)return;
    let stopped=false,running=false,timer:ReturnType<typeof setTimeout>;
    let since=Date.now();
    const clock=setInterval(()=>setSeconds(Math.floor((Date.now()-since)/1000)),1000);
    const headers=rankHeaders();
    function finish(reason:string){
      sessionStorage.removeItem(key);
      setError(reason);setTicket(null);setWaiting(undefined);setCancelling(false);setSeconds(0);
    }
    const request=async(action:string)=>{
      const r=await fetch(api,{method:'POST',headers:{...headers,'Content-Type':'application/json',
        Authorization:'Bearer '+ticket!.secret},body:JSON.stringify({kind:'queue',action,...ticket.preferences}),
        signal:AbortSignal.timeout(8000)});
      if(!r.ok)throw Error();
      return await r.json() as Reply;
    };
    const run=async()=>{
      if(stopped||running)return;
      if(!headers['X-Rank-Key']){finish('identity');return;}
      running=true;clearTimeout(timer);
      const action=ticket.cancel?'cancel':ticket.started?'poll':'start';
      try{
        const reply=await request(action);
        if(stopped)return;
        if(reply.status==='matched'){
          callback.current(ticket.secret,reply.room,reply.color);
          finish('');
          void request('ack').catch(()=>{});
          return;
        }
        if(reply.status!=='waiting'){finish(ticket.cancel||reply.status==='cancelled'?'':reply.status);return;}
        ticket.started=true;
        sessionStorage.setItem(key,JSON.stringify(ticket));
        since=Date.now()-reply.elapsed;
        setSeconds(Math.floor(reply.elapsed/1000));setWaiting(reply);setError('');
      }catch{
        if(stopped)return;
        // A disconnected client must not be trapped in the lobby. A missing
        // heartbeat also removes this ticket from consideration after 15s.
        if(action==='cancel'){finish('offline');return;}
        setError('network');
      }finally{running=false;}
      timer=setTimeout(run,ticket.cancel && action!=='cancel'?0:4000);
    };
    wake.current=()=>void run();
    void run();
    return ()=>{stopped=true;clearTimeout(timer);clearInterval(clock);};
  },[ticket]);
  function start(){
    if(ticket)return;
    const next=newTicket(prefs);
    try{sessionStorage.setItem(key,JSON.stringify(next));setError('');setTicket(next);}
    catch{setError('identity');}
  }
  function cancel(){
    if(!ticket)return;
    ticket.cancel=true;setCancelling(true);
    sessionStorage.setItem(key,JSON.stringify(ticket));
    wake.current();
  }
  return {searching:!!ticket,waiting,seconds,error,start,cancel,cancelling,prefs,configure};
}
