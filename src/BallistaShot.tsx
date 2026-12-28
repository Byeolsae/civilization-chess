import { useId, type CSSProperties } from 'react';
import { BALLISTA_HIT_MS, BALLISTA_LAUNCH_MS } from './skillTiming';
import './ballistaShot.css';

type Point = { x: number; y: number };
export default function BallistaShot({ from, to, victim, blocked }: { from: Point; to: Point; victim?: string; blocked?: boolean }) {
  const fragmentId = useId();
  const dx = to.x-from.x, dy = to.y-from.y, distance = Math.hypot(dx,dy);
  const angle = Math.atan2(dy,dx)*180/Math.PI;
  const style = {
    '--bolt-distance': `${distance-28}px`,
    '--kick-x': `${dx/distance*13}px`, '--kick-y': `${dy/distance*13}px`,
    '--bolt-load': `${BALLISTA_LAUNCH_MS}ms`, '--bolt-flight': `${BALLISTA_HIT_MS-BALLISTA_LAUNCH_MS}ms`,
    '--bolt-hit': `${BALLISTA_HIT_MS}ms`,
  } as CSSProperties;
  return <g className="ballista-shot" style={style}>
    <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
      <g className="ballista-bow" stroke="#321e1a" strokeWidth="2.5" strokeLinejoin="round">
        <path fill="#894631" d="M-42 -9H28L36 0L28 9H-42Z"/>
        <path fill="#bd873d" d="M-6 -29H17V29H-6Z"/>
        <path fill="#4a2421" d="M-36 -6H30V6H-36Z"/>
        <path stroke="#f4cf7a" strokeWidth="2" d="M-34 -8H28M-34 8H28"/>
        <path className="ballista-string" d="M-12 -45L-38 0L-12 45" stroke="#fff1bc" fill="none"/>
        {[-1,1].map(side=><g key={side} transform={`scale(1 ${side})`}>
          <path fill="#aa3231" d="M12 19L7 35L-12 49L-16 42L-2 29L-3 19Z"/>
          <path fill="none" stroke="#ffda83" d="M7 25L3 33L-11 45"/>
          <circle cx="5" cy="21" r="11" fill="#d19647"/>
          <circle cx="5" cy="21" r="6" fill="#592c26" stroke="#ffda83"/>
          <path stroke="#ffe59e" className="ballista-winch" d="M-1 21H11M5 15V27"/>
        </g>)}
      </g>
      <g className="ballista-bolt-flight"><g className="ballista-bolt-load">
        <g className="ballista-speed">
          <path fill="#ffb331" opacity=".58" d="M-164 0L-16 -7V7Z"/>
          <path stroke="#fff5bb" strokeWidth="2.5" d="M-130 0H-48M-88 -10H-25M-103 10H-42"/>
        </g>
        <path fill="#c68b44" stroke="#301e1a" strokeWidth="2" d="M-66 -3H-12V3H-66Z"/>
        <path fill="#af2d29" stroke="#ffca65" strokeWidth="2" d="M-64 0L-69 -9H-56L-46 0L-56 9H-69Z"/>
        <path fill="#a0b7bc" stroke="#252934" strokeWidth="2" d="M0 0L-24 -10L-19 0L-24 10Z"/>
        <path fill="#fffde1" d="M-21 -8L-3 0H-18Z"/>
      </g></g>
    </g>
    <g transform={`translate(${to.x} ${to.y})`}>
      {victim && <g>
        <image className="ballista-victim" href={victim} x="-44" y="-44" width="88" height="88"/>
        {['0,0 -44,-44 0,-44','0,0 0,-44 44,-44','0,0 44,-44 44,44','0,0 44,44 0,44','0,0 0,44 -44,44','0,0 -44,44 -44,-44'].map((points,i)=>{
          const radians=(i*60-120)*Math.PI/180;
          return <g key={i} className="ballista-fragment" style={{
            '--fragment-x':`${Math.cos(radians)*34+dx/distance*28}px`,
            '--fragment-y':`${Math.sin(radians)*34+dy/distance*28+10}px`,
            '--fragment-turn':`${i%2===0?24:-28}deg`,
          } as CSSProperties}>
            <defs><clipPath id={`${fragmentId}-${i}`}><polygon points={points}/></clipPath></defs>
            <image href={victim} x="-44" y="-44" width="88" height="88" clipPath={`url(#${fragmentId}-${i})`}/>
          </g>;
        })}
      </g>}
      <g className="ballista-hit" transform={`rotate(${angle})`}>
        <g className="ballista-hit-flash">
          <ellipse rx="25" ry="38" fill="none" stroke="#fff2b0" strokeWidth="3"/>
          <path fill="#fffadd" d="M-48 0L-9 -5L-15 -32L0 -10L18 -24L10 -4L47 0L9 5L13 28L-2 10L-21 25L-10 4Z"/>
        </g>
        {Array.from({length:12},(_,i)=><g key={i} transform={`rotate(${(blocked?180:0)+(i%2?1:-1)*(10+Math.floor(i/2)*15)})`}>
          <path className="ballista-splinter" style={{'--chip-distance':`${34+(i*17)%47}px`} as CSSProperties}
            fill={i%3?'#fff5b0':'#ffb02e'} d="M0 0L22 -2L29 0L22 2Z"/>
        </g>)}
      </g>
      {victim && <ellipse className="ballista-dust" cy="29" rx="35" ry="12"/>}
    </g>
  </g>;
}
