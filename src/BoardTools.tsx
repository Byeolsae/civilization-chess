import {useEffect,useRef,useState,type PointerEvent} from 'react';
import type {Chess,Square} from 'chess.js';
import {squareAtPoint} from './boardPointer';

type Mark={from:Square;to:Square};
export function useBoardMarks(game:Chess,ply:number,flipped:boolean,cancelQueue:()=>void){
  const [marks,setMarks]=useState<Mark[]>([]);
  const [preview,setPreview]=useState<Mark|null>(null);
  const start=useRef<Square|null>(null);
  function clear(){start.current=null;setMarks([]);setPreview(null);}
  useEffect(clear,[game,ply]);
  useEffect(()=>{
    function escape(e:KeyboardEvent){if(e.key==='Escape'){clear();cancelQueue();}}
    window.addEventListener('keydown',escape);
    return ()=>window.removeEventListener('keydown',escape);
  },[cancelQueue]);
  function at(e:PointerEvent<HTMLDivElement>){
    return squareAtPoint(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect(),flipped);
  }
  const events={
    onContextMenu:(e:React.MouseEvent)=>e.preventDefault(),
    onPointerDownCapture(e:PointerEvent<HTMLDivElement>){
      if(e.button===0){clear();return;}
      if(e.button!==2)return;
      e.stopPropagation();cancelQueue();
      start.current=at(e);
      if(start.current)e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMoveCapture(e:PointerEvent<HTMLDivElement>){
      const from=start.current;
      if(!from)return;
      e.stopPropagation();
      const to=at(e);
      setPreview(to?{from,to}:null);
    },
    onPointerCancelCapture(){start.current=null;setPreview(null);},
    onPointerUpCapture(e:PointerEvent<HTMLDivElement>){
      const from=start.current;
      if(!from)return;
      e.stopPropagation();
      start.current=null;setPreview(null);
      const to=at(e);
      if(to)setMarks(old=>{
        const remaining=old.filter(m=>m.from!==from||m.to!==to);
        return remaining.length===old.length?[...old,{from,to}]:remaining;
      });
    }
  };
  function point(s:Square){
    const x=s.charCodeAt(0)-97,y=8-Number(s[1]);
    return [flipped?7-x:x,flipped?7-y:y].map(n=>n*100+50);
  }
  const overlay=<svg aria-hidden="true" className="board-marks" viewBox="0 0 800 800">
    {(preview?[...marks,preview]:marks).map(({from,to},i)=>{
      const [x,y]=point(from),[u,v]=point(to);
      const length=Math.hypot(u-x,v-y);
      return from===to?<rect key={i} x={x-47} y={y-47} width="94" height="94" fill="#ed603d" opacity=".48"/>:
        <path key={i} transform={`translate(${x} ${y}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})`}
          d={`M0 -9 H${length-38} V-25 L${length} 0 l-38 25 V9 H0Z`} fill="#ffb238" opacity=".85"/>;
    })}
  </svg>;
  return {events,overlay};
}

export function MatchClock({ms}:{ms:number}){
  const seconds=Math.ceil(ms/1000);
  return <time className="match-clock" data-low={ms<=10000}>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</time>;
}