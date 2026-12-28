import type { CSSProperties } from 'react';
import { zeusHitMs } from './skillTiming';
import './zeusStrike.css';

type Point={x:number;y:number};

// Build the bolt in local coordinates so the tip hits the exact square center.
// Fixed offsets keep the forks steady across re-renders and board flips.
function channel(length:number,index:number){
  const steps=Math.max(7,Math.ceil(length/32));
  const spread=Math.min(length*.12,index?15:32);
  const nodes=Array.from({length:steps+1},(_,i)=>{
    const t=i/steps;
    const jag=Math.sin(i*2.39+index)*.62+Math.sin(i*5.31)*.54;
    return {x:t*length,y:(i===0||i===steps)?0:spread*jag};
  });
  const path='M'+nodes.map(p=>p.x+','+p.y).join('L');
  const forks=nodes.map(({x,y},i)=>{
    if(i%4!==2 || i>=steps-1)return '';
    const side=(y>0?1:-1)*spread;
    return 'M'+x+' '+y+'l'+spread*.7+' '+side+' -4 '+side*.34+' '+spread+' '+side*.68;
  }).join('');
  return {path,forks};
}

function Bolt({start,end,index}:{start:Point;end:Point;index:number}){
  const dx=end.x-start.x,dy=end.y-start.y;
  const {path,forks}=channel(Math.hypot(dx,dy),index);
  const travel=index?100:140;
  const style={'--travel':travel+'ms','--cast':zeusHitMs(index)-travel+'ms'} as CSSProperties;
  return <g transform={`translate(${start.x} ${start.y}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`} style={style}>
    <g className="zeus-channel" strokeLinejoin="miter" strokeMiterlimit="2.5">
      <path d={path} pathLength="1" stroke="#264cca" strokeWidth={index?13:22} opacity=".7"/>
      <path d={path} pathLength="1" stroke="#54ddff" strokeWidth={index?8:14}/>
      <path d={path} pathLength="1" stroke="#fffde2" strokeWidth={index?4:7}/>
      <path d={forks} pathLength="1" stroke="#baf7ff" strokeWidth={index?2:3}/>
    </g>
  </g>;
}

function Discharge({primary}:{primary:boolean}){
  return <g transform={primary?undefined:'scale(.7)'}>
    <circle className="zeus-wave" r="52" stroke="#82e6ff" strokeWidth="4"/>
    <g className="zeus-core">
      <path fill="#fffddd" stroke="#62d9ff" strokeWidth="3" d="M0 -71L9 -16L39 -36L18 -8L72 0L15 10L32 35L6 18L0 55L-9 17L-34 34L-18 7L-63 0L-17 -9L-32 -36L-7 -16Z"/>
    </g>
    {Array.from({length:primary?12:7},(_,i)=><g key={i} transform={'rotate('+(i*137.5)+')'}>
      <path className="zeus-spark" fill={i%3?'#d5ffff':'#ffd656'} d="M0 -2L23 0L0 3L-9 0Z"
        style={{'--reach':(55+i*19%36)+'px'} as CSSProperties}/>
    </g>)}
    <path className="zeus-corona" d="M-39 18L-51 -6L-40 -2L-46 -30L-25 -27L-10 -48M15 -43L35 -28L36 -37L53 -5L41 -10L47 18M31 29L15 46L9 37L-14 48L-30 30" strokeWidth="3" stroke="#cdffff"/>
  </g>;
}

export function ZeusStrike({points,blocked,intercepted}:{points:Point[];blocked:boolean;intercepted:boolean}){
  return <g fill="none" strokeLinejoin="round">
    {points.map((p,i)=>{
      const start=i?points[i-1]:{x:p.x+(p.x>400?-1:1)*Math.min(115,45+p.y*.14),y:-12};
      const hit=zeusHitMs(i);
      return <g key={i} style={{'--hit':hit+'ms'} as CSSProperties}>
        <Bolt start={start} end={p} index={i}/>
        <g transform={`translate(${p.x} ${p.y})`}>
          {!i&&<g className="zeus-aim">
            {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+')'} d="M-16 -42L0 -35L16 -42" stroke="#ffdf73" strokeWidth="5"/>)}
          </g>}
          {intercepted&&i===points.length-1?null:blocked?
            <g className="world-pop" style={{animationDelay:hit+'ms'}}>
              <path d="M-42 -12Q0 -53 42 -12V7Q29 36 0 42Q-29 36 -42 7Z" fill="#07536499" stroke="#ffdc85" strokeWidth="5"/>
              <path d="M-19 4Q0 -14 19 4Q0 22 -19 4Z" fill="#ffdc85"/><circle cy="4" r="6" fill="#0c4653"/>
            </g>:<Discharge primary={!i}/>}
        </g>
      </g>;
    })}
  </g>;
}

const shockArc="M27 21L11 37L19 39L6 57L16 56L14 71L29 82";

export function ShockMark(){
  return <svg className="status-electric" viewBox="0 0 100 100" aria-hidden="true">
    <g className="shock-circuit" strokeLinejoin="round" fill="none">
      {[-1,1].map(side=><g key={side} transform={side===1?undefined:'translate(100 0) scale(-1 1)'}>
        <path d={shockArc} stroke="#153a85" strokeWidth="6"/>
        <path d={shockArc} stroke="#81ecff" strokeWidth="3.5"/>
        <path className="shock-current" pathLength="1" d={shockArc} stroke="white" strokeWidth="4"/>
      </g>)}
    </g>
    <path transform="translate(14 0) scale(.72)" fill="#ffe063" stroke="#152f64" strokeWidth="3" strokeLinejoin="round" d="M48 3H62L52 14H61L40 34L45 20H36Z"/>
  </svg>;
}
