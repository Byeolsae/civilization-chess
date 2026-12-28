import { useId, type CSSProperties } from 'react';
import { boardPoint, type SkillEffect } from './skillEffectEvents';
import { BALLISTA_HIT_MS } from './skillTiming';
import { translateUi } from './i18n';
import './praetorian.css';

const shards = [
  ['M-34 -43H5L-5 -14L4 -3L-15 4L-34 -6Z',-43,-21,-32],
  ['M5 -43H34V-8L13 5L4 -3L-5 -14Z',39,-25,38],
  ['M-34 -6L-15 4L4 -3L-4 16L4 43H-34Z',-27,49,-29],
  ['M4 -3L13 5L34 -8V43H4L-4 16Z',37,44,32],
] as const;

export default function Praetorian({effect,flipped,attacker}:{effect:SkillEffect;flipped:boolean;attacker?:string}) {
  const id=useId();
  const a=boardPoint(effect.from,flipped), target=boardPoint(effect.to,flipped), guard=boardPoint(effect.squares[0],flipped);
  const royal=effect.skill==='guard-block';
  const distance=Math.hypot(target.x-a.x,target.y-a.y)||1;
  const ux=(target.x-a.x)/distance, uy=(target.y-a.y)/distance;
  const gap=effect.ranged?47:royal?43:32;
  const x=target.x-ux*gap, y=target.y-uy*gap;
  // Start at the shield held in the lower left of the knight sprite.
  const dx=guard.x-13-x, dy=guard.y+15-y;
  const style={
    '--guard-x':dx+'px','--guard-y':dy+'px',
    '--lunge-x':x-a.x-ux*32+'px','--lunge-y':y-a.y-uy*32+'px',
    '--brace':(effect.ranged?BALLISTA_HIT_MS:450)+'ms',
  } as CSSProperties;
  return <g className="praetorian" style={style}>
    <defs>
      <g id={id} strokeLinejoin="round">
        <path d="M-29 -32Q0 -43 29 -32V31Q0 42 -29 31Z" stroke="#48221c" strokeWidth="5" fill={effect.shieldOwner==='b'?'#6a1726':'#ad2426'}/>
        <path d="M-27 -31Q0 -41 27 -31V30Q0 40 -27 30Z" fill="none" stroke="#ffd679" strokeWidth="3"/>
        {[-1,1].map(s=><path key={s} transform={`scale(${s} 1)`} fill="#ffd677" d="M5 -6L23 -21L21 -12L12 -7L23 -10L19 -3L7 1ZM6 4L21 8L14 12L19 24L5 10L11 9Z"/>)}
        <path fill="#ffe5a0" d="M0 -32L5 -12L0 31L-5 -12Z"/>
        <circle r="10" stroke="#5d2d1f" strokeWidth="3" fill="#db9441"/>
        <path fill="#fff1b8" d="M0 -8L6 0L0 8L-6 0Z"/>
      </g>
      {shards.map(([d],i)=><clipPath key={i} id={id+'-part'+i}><path d={d}/></clipPath>)}
    </defs>
    {attacker&&<g transform={`translate(${a.x} ${a.y})`}><g className="guard-attacker"><image href={attacker} x="-43" y="-43" width="86" height="86"/></g></g>}
    <g transform={`translate(${x} ${y})`}>
      {royal&&<path className="praetorian-trail" pathLength="1" d={`M${dx} ${dy}L0 0`} stroke="#ffdc84" strokeWidth="7" strokeLinecap="round"/>}
      <g className="praetorian-lift">
        <use href={'#'+id} className="praetorian-solid"/>
        {shards.map(([,sx,sy,r],i)=><g key={i} className="praetorian-shard" style={{'--sx':sx+'px','--sy':sy+'px','--spin':r+'deg'} as CSSProperties}>
          <use href={'#'+id} clipPath={`url(#${id}-part${i})`}/>
        </g>)}
        <path className="praetorian-crack" d="M3 -36L-5 -14L4 -3L-4 16L2 35M-29 -3L-15 4L4 -3L13 5L29 -5" fill="none" stroke="#fff9cd" strokeWidth="3"/>
      </g>
      {!effect.ranged&&<>
        <circle className="guard-impact-ring" r="29"/>
        {Array.from({length:10},(_,i)=><g key={i} transform={`rotate(${i*36})`}><path className="guard-impact-spark" d="M0 -25V-54"/></g>)}
      </>}
    </g>
    {royal&&<g transform={`translate(${target.x} ${target.y})`}>
      <g className="praetorian-wreath" fill="#ffda79" stroke="#744021" strokeWidth="1.5">
        {[-1,1].map(s=><g key={s} transform={`scale(${s} 1)`}>
          <path d="M4 42Q49 36 42 -10" fill="none" stroke="#ffdf8a" strokeWidth="3"/>
          {[0,1,2,3,4].map(i=><path key={i} transform={`rotate(${i*17-11})`} d="M42 0Q35 -9 42 -18Q48 -8 42 0M42 1Q46 -10 55 -10Q54 -1 42 1"/>)}
        </g>)}
      </g>
      <text className="guard-protected" y={target.y<100?63:-44} textAnchor="middle">{translateUi('보호됨')}</text>
    </g>}
  </g>;
}
