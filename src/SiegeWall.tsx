import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { Square } from 'chess.js';
import { boardPoint } from './skillEffectEvents';
import './siegeWall.css';

type Phase = 'building' | 'standing' | 'falling';
const corners = [[0,0],[200,0],[200,200],[0,200]];
const lockTime = 820;

function Standard({index,top}: {index:number;top:boolean}) {
  const x = index===0 || index===3 ? 9 : 191;
  const y = index<2 ? 9 : 191;
  // At the top edge, hang the standard below its socket instead of clipping it.
  const hang = top && index<2;
  return <g transform={`translate(${x} ${y})`}>
    <g className="siege-standard" style={{'--delay':index*58+'ms'} as CSSProperties}>
      <path d="M-9 -6L0 -10 9 -6V6L0 10 -9 6Z" fill="#573026" stroke="#351c16" strokeWidth="2"/>
      <path d="M-7 -4H7V4H-7Z" fill="#d89c4c"/>
      <g transform={hang?'translate(0 34)':undefined} stroke="#402016" strokeLinejoin="round" strokeWidth="2">
        <path d="M0 -40V0" strokeWidth="5"/>
        <path d="M0 -40V0" stroke="#edbe60" strokeWidth="2"/>
        <path d="M0 -47L5 -38 0 -33 -5 -38Z" fill="#ffdf84"/>
        <path d="M-12 -33H12V-11L0 -5 -12 -11Z" fill="#951d2b"/>
        <path d="M-9 -31V-13L0 -9 9 -13V-31" fill="#c62b36" stroke="#f1b94c" strokeWidth="1.6"/>
        <path d="M-15 -33H15" strokeWidth="5"/>
        <path d="M-15 -33H15" stroke="#ffda7c" strokeWidth="2.4"/>
        <path d="M0 -28L2 -24 8 -25 5 -21 2 -20 0 -15 -2 -20 -5 -21 -8 -25 -2 -24Z" fill="#ffdf83" stroke="none"/>
      </g>
    </g>
  </g>;
}

export default function SiegeWall({squares,flipped,phase}: {squares:Square[];flipped:boolean;phase:Phase}) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(()=>{
    if (phase==='standing' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frame = ref.current?.closest('.board-frame');
    const shake = frame?.animate([0,5,-4,2,-1,0].map(y=>({translate:'0 '+y+'px'})),
      {delay:phase==='building'?lockTime:95,duration:210});
    return ()=>shake?.cancel();
  },[phase]);
  const points = squares.map(s=>boardPoint(s,flipped));
  const x = Math.min(...points.map(p=>p.x))-50;
  const y = Math.min(...points.map(p=>p.y))-50;
  const atEdge = [y===0,x===600,y===600,x===0];
  return <g ref={ref} className={'siege-wall siege-'+phase} transform={`translate(${x} ${y})`}>
    {phase!=='standing'&&<g transform="translate(100 100)">
      <rect className="siege-impact" style={{animationDelay:(phase==='building'?lockTime:85)+'ms'}} x="-96" y="-96" width="192" height="192" rx="6" fill="none" stroke="#ffdb8c" strokeWidth="5"/>
    </g>}
    {corners.map(([cx,cy],side)=>
      <g key={side} transform={`translate(${cx} ${cy}) rotate(${side*90})`}>
        {Array.from({length:15},(_,i)=>{
          const delay = phase==='falling' ? Math.abs(i-7)*18 : 275+i*29;
          return <g key={i} transform={`translate(${16+i*12} ${atEdge[side]?7:0})`} style={{
            '--delay':delay+'ms','--spin':(i%2?54:-67)+'deg','--drift':(i%3-1)*15+'px',
            '--drop':(i%2?1:-1)*(12+i%4*6)+'px'
          } as CSSProperties}>
            <g className="siege-stake">
              <path d="M-6 10V1L0 -7 6 1V10Z" fill={i%2?'#96502c':'#af6634'} stroke="#44261d" strokeWidth="1.6" strokeLinejoin="round"/>
              <path d="M-4 1L0 -5 4 1Z" fill="#efb967"/>
              <path d="M-3 2V9" stroke="#db9754" strokeWidth="2"/>
              <path d="M-6 4H6V8H-6Z" fill="#553127"/>
              <circle cx="0" cy="6" r="1.4" fill="#f3c676"/>
            </g>
            {phase==='falling' && <path className="siege-chip" d="M-3 0L5 -3 1 11Z" fill="#d18a42" stroke="#63391d"/>}
          </g>;
        })}
        {phase!=='standing' && [26,62,100,138,174].map((at,i)=>
          <g key={'dust'+i} transform={`translate(${at} 5)`}>
            <g className="siege-dust" style={{'--delay':(phase==='building'?lockTime:i*30+80)+'ms'} as CSSProperties}>
              <circle r="12"/><circle cx="-11" cy="4" r="7"/><circle cx="10" cy="-2" r="9"/>
            </g>
          </g>)}
      </g>)}
    {corners.map((_,i)=><Standard key={i} index={i} top={y===0}/>)}
  </g>;
}
