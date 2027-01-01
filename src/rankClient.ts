import { useEffect, useState } from 'react';
import type { Ladder } from './ladder';
import {useAccount} from './Account';

export function useLadder() {
  const {user}=useAccount();
  const [data,setData]=useState<Ladder>();
  const [failed,setFailed]=useState(false);
  const [request,setRequest]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    let active=true;
    async function load(){
      const response=await fetch('/api/pvp?ladder=1',{
        signal:controller.signal,cache:'no-store',
      });
      if(!response.ok)throw Error();
      const result:Ladder=await response.json();
      if(active)setData(result);
    }
    load().catch(()=>{if(active)setFailed(true);}).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;clearTimeout(timeout);controller.abort();};
  },[request,user?.tag]);
  return {data,failed,reload:()=>{setFailed(false);setRequest(n=>n+1);}};
}
