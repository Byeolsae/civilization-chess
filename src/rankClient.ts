import { useEffect, useState } from 'react';
import type { Ladder } from './ladder';
import { api } from './onlineEndpoint';

const key='civilization-chess.rank-key.v1';
function identity() {
  const saved=localStorage.getItem(key);
  if(saved && /^[a-f0-9]{64}$/.test(saved))return saved;
  const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  localStorage.setItem(key,secret);
  return secret;
}

const profileKey='civilization-chess.local-profile';
export function browserName(){
  try{return localStorage.getItem(profileKey)?.slice(0,24)??'';}catch{return '';}
}
export async function publishName(name:string){
  const response=await fetch(api,{
    method:'POST',headers:{Authorization:'Bearer '+identity(),'Content-Type':'application/json'},
    body:JSON.stringify({kind:'profile',name}),signal:AbortSignal.timeout(12000),
  });
  if(!response.ok||(await response.json()).name!==name)throw Error();
  localStorage.setItem(profileKey,name);
}

export async function publishPhoto(image:string|null) {
  const response=await fetch(api,{
    method:'POST',headers:{Authorization:'Bearer '+identity(),'Content-Type':'application/json'},
    body:JSON.stringify({kind:'photo',image}),signal:AbortSignal.timeout(12000),
  });
  if(!response.ok)throw Error();
  const {photo}=await response.json();
  if(image ? typeof photo!=='string' : photo!==null)throw Error();
}

export function rankHeaders():Record<string,string> {
  try {return {'X-Rank-Key':identity()};}
  catch {return {};} // Storage disabled: the room can still be played unranked.
}

export function useLadder() {
  const [data,setData]=useState<Ladder>();
  const [failed,setFailed]=useState(false);
  const [request,setRequest]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    let active=true;
    async function load(){
      const response=await fetch(api+'?ladder=1',{
        headers:{Authorization:'Bearer '+identity()},signal:controller.signal,cache:'no-store',
      });
      if(!response.ok)throw Error();
      const result:Ladder=await response.json();
      if(active)setData(result);
    }
    load().catch(()=>{if(active)setFailed(true);}).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;clearTimeout(timeout);controller.abort();};
  },[request]);
  return {data,failed,reload:()=>{setFailed(false);setRequest(n=>n+1);}};
}
