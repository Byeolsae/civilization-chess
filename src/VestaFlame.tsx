import type { CSSProperties } from 'react';
import { boardPoint, type SkillEffect } from './skillEffectEvents';
import './vesta.css';

function Flame() {
  return <g strokeLinejoin="round">
    <path d="M0 19C-17 18-21 4-13-7L-10 1C-5-8 1-13-3-24Q11-18 10-3L15-9C22 9 12 19 0 19Z" fill="#ff6530" stroke="#7b2518" strokeWidth="2.5"/>
    <path d="M0 16Q-12 15-9 3L-5 7Q2 0 2-10C14 4 9 15 0 16Z" fill="#ffd04a"/>
    <path d="M0 15Q-6 13 1 4Q8 14 0 15" fill="#fff9cd"/>
  </g>;
}

export function VestaMark({count,bonus}:{count:number;bonus:boolean}) {
  return <svg className={'vesta-mark'+(bonus?' vesta-ready':'')} viewBox="0 0 100 100" aria-hidden="true">
    <path d="M10 69C-2 98 102 98 90 69" stroke="#8a3119" strokeWidth="5" fill="none"/>
    <path d="M10 69C-2 98 102 98 90 69" stroke="#ffce55" strokeWidth="2.6" fill="none"/>
    <g transform="translate(18 66) scale(.8)"><g className="vesta-flicker"><Flame/></g></g>
    {[0,1,2].map(i=><circle key={i} cx={38+12*i} cy={i===1?90:89} r="4.7" fill={i<3-count?'#ffda5b':'#472720'} stroke="#7d341a" strokeWidth="2"/>)}
  </svg>;
}

export function VestaEffect({effect,flipped}:{effect:SkillEffect;flipped:boolean}) {
  const end = boardPoint(effect.to,flipped);
  const from = boardPoint(effect.from,flipped);
  const fading = effect.skill==='vesta-out';
  const flying = effect.skill==='vesta-heir';
  const dx = flying ? from.x-end.x : 0, dy = flying ? from.y-end.y : -46;
  const arc = Math.min(end.y,from.y)<75 ? 30 : -45;
  const route=`M${dx} ${dy} Q${dx/2} ${dy/2+arc*2} 0 0`;
  const style = {'--vx':dx+'px','--vy':dy+'px','--mx':(dx*.5)+'px','--my':(dy*.5+arc)+'px',
    '--arrival':flying?'470ms':'230ms'} as CSSProperties;
  return <g transform={`translate(${end.x} ${end.y})`} style={style} className="vesta-fx">
    {!fading && <>
      {flying&&<>
        <path className="vesta-ribbon" d={route} pathLength="1" stroke="#e65824" strokeWidth="9" strokeLinecap="round" fill="none"/>
        <path className="vesta-ribbon" d={route} pathLength="1" stroke="#fff491" strokeWidth="3" strokeLinecap="round" fill="none"/>
        <g transform={`translate(${dx} ${dy})`}><circle className="vesta-launch" r="34" fill="none" stroke="#ffc353" strokeWidth="4"/></g>
      </>}
      {[3,2,1,0].map(i=><g key={i} className={flying?'vesta-relay':'vesta-flight'} style={{animationDelay:i*27+'ms',offsetPath:flying?`path('${route}')`:undefined}}>
        {i?<circle r={15-i*3} fill={i===1?'#fff5a0':'#ff922e'}/>:<Flame/>}
      </g>)}
      <circle className="vesta-wave" r="44" stroke="#ffcb52" strokeWidth="5" fill="none"/>
    </>}
    <g style={fading?{'--arrival':'0ms'} as CSSProperties:undefined}>
      {Array.from({length:12},(_,i)=><g key={i} transform={`rotate(${i*30})`}>
        <path className="vesta-ember" fill={i%2?'#ff7b32':'#ffe467'} d="M0 -12L4 1 0 6 -4 1Z"/>
      </g>)}
    </g>
  </g>;
}
