import { localize, useLocale } from './i18n';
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

export function MatchClock({ms, running, increment, color}: {
  ms: number; running: boolean; increment: number; color: 'w' | 'b';
}) {
  const ko = useLocale() === 'ko';
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const low = seconds <= 10;
  const side = color === 'w' ? (ko ? '백' : localize('White')) : (ko ? '흑' : localize('Black'));
  const label = ko ? side+' 남은 시간 '+minutes+'분 '+rest+'초' : side+' time left '+minutes+'m '+rest+'s';
  const bonus = increment ? (ko ? ' · 증분 '+increment+'초' : ' · '+increment+'s increment') : '';
  return <time className="match-clock" role="timer" dateTime={'PT'+seconds+'S'}
    aria-label={label+bonus} title={label+bonus} data-running={running && seconds>0} data-low={low}>
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2" opacity=".38"/>
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2.5"
        pathLength="60" strokeDasharray={(seconds ? rest || 60 : 0)+' 60'} transform="rotate(-90 16 16)"/>
      <path d="M16 8V16L22 19" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/>
    </svg>
    <strong>{String(minutes).padStart(2,'0')}:{String(rest).padStart(2,'0')}</strong>
    {increment>0 && <small>+{increment}</small>}
    {low && <span className="clock-countdown" aria-hidden="true">
      {Array.from({length:10},(_,i)=><i key={i} data-lit={i<seconds}/>)}
    </span>}
  </time>;
}