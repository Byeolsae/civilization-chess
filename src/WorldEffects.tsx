import type { CSSProperties } from 'react';
import { boardPoint, type SkillEffect } from './skillEffectEvents';
import { BALLISTA_HIT_MS, BALLISTA_LAUNCH_MS, POSEIDON_WAVE_MS } from './skillTiming';
import './worldEffects.css';

type Point = {x:number;y:number};
const at=({x,y}:Point)=>'translate('+x+' '+y+')';
const delay=(ms:number)=>({animationDelay:ms+'ms'});
const count=(n:number)=>Array.from({length:n},(_,i)=>i);
const angle=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
const gold='#ffdc85', red='#9d2933', sea='#1396ac', ivory='#fff9dc';

function Burst({ms=0,tint=gold,n=10}:{ms?:number;tint?:string;n?:number}){
  return <g fill={tint} stroke="#512e29" strokeWidth=".8">
    {count(n).map(i=><g key={i} transform={'rotate('+360*i/n+')'}>
      <path className="world-shard" style={delay(ms+17*(i%3))} d={i%2?'M-3 -32L0 -56L3 -32L0 -24Z':'M-4 -28L2 -42L5 -32L1 -24Z'}/>
    </g>)}
  </g>;
}
function Laurel(){
  return <g stroke="#713b26" strokeWidth="1.5" fill={gold}>
    {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
      <path d="M-5 46Q56 28 34 -24" fill="none" stroke={gold} strokeWidth="4"/>
      {count(7).map(i=><path key={i} transform={'rotate('+(-32+i*18)+')'} d="M39 4Q31 -8 42 -17Q48 -8 39 4Z"/>)}
    </g>)}
  </g>;
}
function Wings(){
  return <g fill="#12596a" stroke={gold} strokeWidth="2">
    {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
      <g className="world-wing">{count(5).map(i=><path key={i} transform={'rotate('+i*9+')'} d="M6 0Q35 -22 89 -17Q71 -1 9 6Z"/>)}</g>
    </g>)}
    <circle r="13" fill="#b13f28"/><circle r="7" fill={gold}/>
  </g>;
}
function Lightning({points,blocked}:{points:Point[];blocked:boolean}){
  return <g strokeLinejoin="bevel" fill="none">
    {points.map((p,i)=>{
      const start=i?points[i-1]:{x:p.x+(p.x>400?-60:60),y:0};
      const length=Math.hypot(p.x-start.x,p.y-start.y);
      const ms=100+i*135;
      const path='M0 0 L'+length*.32+' -9 L'+length*.26+' 8 L'+length*.7+' -6 L'+length*.62+' 11 L'+length+' 0';
      return <g key={i}>
        <g transform={at(start)+' rotate('+angle(start,p)+')'}>
          <g className="world-bolt" style={delay(ms)}>
            <path d={path} stroke="#3155b2" strokeWidth="13"/><path d={path} stroke="#73ebff" strokeWidth="9"/><path d={path} stroke="white" strokeWidth="4"/>
            <path d={'M'+length*.7+' -6 l12 -16 2 6 22 -21'} stroke="#d3ffff" strokeWidth="3"/>
          </g>
        </g>
        <g transform={at(p)}>{blocked?<g className="world-pop" style={delay(ms+70)}><path d="M-42 -12Q0 -53 42 -12V7Q29 36 0 42Q-29 36 -42 7Z" fill="#07536499" stroke={gold} strokeWidth="5"/><path d="M-19 4Q0 -14 19 4Q0 22 -19 4Z" fill={gold}/><circle cy="4" r="6" fill="#0c4653"/></g>:<Burst ms={ms+80} tint="#b9ffff"/>}</g>
      </g>;
    })}
  </g>;
}
function Tide({direction,to}:{direction:number;to:Point}){
  const origin=[{x:0,y:to.y},{x:800,y:to.y},{x:to.x,y:800},{x:to.x,y:0}][direction];
  return <g className="fx-wave" style={{'--wave-duration':POSEIDON_WAVE_MS+'ms'} as CSSProperties}>
    <g transform={at(origin)+' rotate('+[0,180,-90,90][direction]+')'}>
      <path fill="#1466aa88" d="M-286 -48H0V48H-264Q-96 30 -223 14Q-288 -4 -167 -12Q-91 -20 -286 -48Z"/>
      <path fill="#23bfc4cc" d="M-179 -48H0V48H-163Q-59 32 -129 17Q-188 0 -81 -7Q-34 -21 -179 -48Z"/>
      <path d="M0 -48Q27 -30 -4 -16Q19 2 -1 12Q18 33 -3 48" stroke="#ebffff" strokeWidth="10" fill="none"/>
      {count(13).map(i=><g key={i} transform={'translate(0 '+(i*7-42)+')'}><circle className="world-foam" style={delay(-i*83)} fill="white" r={2+i%4}/></g>)}
      <path d="M-106 0H30M-50 -23Q-42 0 -18 0Q-42 0 -50 23M-50 -23H7M-50 23H7" fill="none" stroke="#06476e" strokeWidth="9"/>
      <path d="M-106 0H30M-50 -23Q-42 0 -18 0Q-42 0 -50 23M-50 -23H7M-50 23H7" fill="none" stroke={gold} strokeWidth="5"/>
      {[0,-23,23].map(y=><path key={y} transform={'translate('+(y?4:24)+' '+y+')'} fill={gold} stroke="#73452a" d="M-4 -8L21 0L-4 8Z"/>)}
    </g>
  </g>;
}
function Embark({from,to,boarding,pawn}:{from:Point;to:Point;boarding:boolean;pawn?:string}){
  const a=boarding?to:from,b=boarding?from:to;
  return <g>
    <g transform={at(from)}>
      <g transform={"rotate("+angle(from,to)+") scale("+Math.hypot(to.x-from.x,to.y-from.y)/100+" 1)"}><g className="world-ramp">
        <path d="M18 -12H81V12H18Z" fill="#824022" stroke="#48251b" strokeWidth="3"/>
        {count(6).map(i=><path key={i} d={'M'+(23+10*i)+' -11v22'} stroke="#edb471" strokeWidth="6"/>)}
      </g></g>
    </g>
    <g transform={at(a)}><g className="world-cargo" style={{'--x':b.x-a.x+'px','--y':b.y-a.y+'px','--start':boarding?1:0,'--end':boarding?0:1} as CSSProperties}>
      {pawn&&<image href={pawn} x="-43" y="-43" width="86" height="86"/>}
    </g></g><g transform={at(b)}><Burst ms={540} n={6}/></g>
  </g>;
}
function SandVortex({points,center}:{points:Point[];center:Point}){
  return <g>
    {points.map((p,i)=><g key={i} transform={at(p)}>
      <g className="world-dune" style={delay(Math.hypot(center.x-p.x,center.y-p.y)*1.8)}>
        <path d="M-50 10C-18 -35 18 55 50 10V50H-50Z" fill="#db853899"/>
        <path d="M-50 10C-18 -35 18 55 50 10M-50 23C-18 -22 18 68 50 23" fill="none" stroke="#ffe2a5" strokeWidth="4"/>
      </g>
    </g>)}
    <g transform={at(center)}>
      {count(5).map(i=><g key={i} transform={'translate(0 '+(43-i*21)+') scale('+(0.43+i*.2)+' .28)'}>
        <circle className="world-whirl" style={delay(i*48)} r="92" stroke={i%2?'#b3682c':'#ffdf90'} strokeWidth="14" strokeDasharray="230 30 50 23" fill="none"/>
      </g>)}
    </g>
  </g>;
}
function Seal({kind}:{kind:string}){
  if(kind==='legion')return <g stroke={gold} strokeWidth="3" fill={red}>
    <path d="M-25 -33Q0 -42 25 -33V29L0 40L-25 29Z"/>
    <path fill={gold} stroke="none" d="M0 -33L5 -6L22 -22L15 -4L22 -1L4 6L0 34L-4 6L-22 -1L-15 -4L-22 -22L-5 -6Z"/>
    <circle r="8" fill="#773033"/>
  </g>;
  if(kind==='sphinx')return <g fill="#17435b" stroke={gold} strokeWidth="3">
    <path d="M-45 0Q0 -47 45 0Q0 41 -45 0ZM-35 -24Q-6 -44 39 -23M-8 16V35L4 23M13 14Q41 38 41 16Q38 9 32 17"/>
    <circle r="15" fill={gold}/><circle r="9" fill="#142b44"/>
  </g>;
  if(kind==='pyramid')return <g stroke={gold} strokeWidth="3"><path fill="#91522d" d="M0 -43L46 31H-46Z"/><path fill={gold} d="M0 -43L46 31H16Z"/><path d="M-13 -21H13" stroke="white"/></g>;
  if(kind==='philosophy'||kind==='answer')return <g>
    <path d="M-22 -33H22L32 -24V23L0 43L-32 23V-24Z" fill="#213456" stroke={gold} strokeWidth="3"/>
    <path d={kind==='answer'?'M-17 0L-3 15L18 -16':'M-12 -10C-12 -28 16 -27 13 -10C12 -2 0 -3 0 8M0 19v1'} fill="none" stroke={ivory} strokeWidth="7" strokeLinecap="round"/>
  </g>;
  return <><Laurel/><path fill={gold} stroke="#764524" strokeWidth="2" d="M-24 -13L-13 0L0 -20L13 0L24 -13L18 17H-18Z"/></>;
}

export function UnderworldDoors(){
  return <>
      {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}><g className="world-gate">
        <path d="M0 -137Q74 -136 82 -62V107H0Z" fill="#201737" stroke="#c697fa" strokeWidth="4"/>
        <path d="M12 -110L65 -49V87H12ZM0 25L32 -12L0 -50" stroke="#925fd2" fill="none" strokeWidth="4"/>
      </g></g>)}<g transform="translate(0 10)"><Burst ms={1870} tint="#ceadff"/></g>
  </>;
}


export function WorldEffect({effect:e,flipped,pawn}:{effect:SkillEffect;flipped:boolean;pawn?:string}){
  const from=boardPoint(e.from,flipped),to=boardPoint(e.to,flipped);
  const pts=e.squares.map(s=>boardPoint(s,flipped));
  const skill=e.skill;
  const here=(node:React.ReactNode)=><g transform={at(to)}>{node}</g>;
  switch(skill){
    case 'zeus':return <Lightning points={pts} blocked={!!e.blocked && !e.legionBlock}/>;
    case 'poseidon':return <Tide direction={(e.direction??0)^(flipped?1:0)} to={to}/>;
    case 'trojan':case 'deploy':return <Embark from={from} to={to} boarding={skill==='trojan'} pawn={pawn}/>;
    case 'set':return <SandVortex center={to} points={pts}/>;
    case 'twelve-tables':return <g transform="translate(400 400)"><g className="world-pop">
      {count(12).map(i=><g key={i} transform={'translate('+((i%6-2.5)*39)+' '+(i<6?-31:31)+')'}>
        <path d="M-17 -28H17V28H-17Z" fill={red} stroke={gold} strokeWidth="2"/>
        <path d="M-10 -14H10M-10 -5H10M-10 4H5" stroke={gold} strokeWidth="3"/>
      </g>)}<Seal kind="legion"/></g><Burst ms={280}/></g>;
    case 'nile':case 'roads':{
      if(pts.length>1)return <g>{pts.map((p,i)=><g key={i} transform={at(p)}><path className="world-pop" style={delay((new Set(pts.map(q=>q.x)).size>2?p.x:p.y)*1.15)} d="M-28 1L0 -14L28 1L0 16Z" stroke={gold} fill={red} strokeWidth="3"/></g>)}</g>;
      const l=Math.hypot(to.x-from.x,to.y-from.y);
      return <g transform={at(from)+' rotate('+angle(from,to)+')'}>
        <path className="world-route" pathLength="1" d={'M0 0Q'+l/2+' -55 '+l+' 0'} stroke={skill==='nile'?sea:red} strokeWidth="13" fill="none"/>
        <path className="world-route" pathLength="1" d={'M0 0Q'+l/2+' -55 '+l+' 0'} stroke={skill==='nile'?'#9cffff':gold} strokeWidth="5" fill="none"/>
        <g transform={'translate('+l+' 0)'}><Burst ms={310} tint={skill==='nile'?'#afffff':gold}/></g>
      </g>;
    }
    case 'pyramid':case 'legion':case 'democracy':case 'sphinx':case 'answer':case 'philosophy':case 'glory':case 'olympics':
      return <g>{skill==='democracy'&&here(<Burst/>)}{pts.map((p,i)=><g key={i} transform={at(p)}>
        {skill==='pyramid'&&e.squares[i]!==e.to?<path className="world-pop" style={delay(230)} d="M-45 -30V-45H-30M30 -45H45V-30M45 30V45H30M-30 45H-45V30" stroke={gold} strokeWidth="6" fill="none"/>:
        <g className="world-pop" style={delay(Math.min(5,i)*55)}>
          <g transform={skill==='glory'||skill==='democracy'?'translate(0 -20) scale(.6)':''}><Seal kind={skill}/></g>
        </g>}
      </g>)}{skill==='olympics'&&here(<Burst n={16} ms={260}/>)}</g>;
    case 'ballista':return <g>
      {here(<g className="world-sight" style={{animationDuration:BALLISTA_HIT_MS+"ms"}}><circle r="42" stroke={red} strokeWidth="4" fill="none"/><path d="M-51 0H-27M51 0H27M0 -51V-27M0 51V27" stroke={gold} strokeWidth="6"/></g>)}
      <g transform={at(from)+' rotate('+angle(from,to)+')'}>
        <path d={'M20 0H'+Math.hypot(to.x-from.x,to.y-from.y)} className="world-route" style={{...delay(BALLISTA_LAUNCH_MS),animationDuration:'420ms'}} pathLength="1" stroke="#fff1bc" strokeWidth="5"/>
        <Burst ms={BALLISTA_LAUNCH_MS} n={6}/>
      </g>{here(<Burst ms={BALLISTA_HIT_MS} n={15}/>)}</g>;
    case 'guard-block':return here(<g className="world-pop" style={delay(240)}><Laurel/><path transform="translate(0 -38) scale(.5)" fill={gold} stroke={red} strokeWidth="3" d="M0 -9L-70 -30L-52 -7L-29 1L-48 4L-30 15L-9 10L0 28L9 10L30 15L48 4L29 1L52 -7L70 -30L4 -16L14 -23L0 -29L-8 -25Z"/></g>);
    case 'shield':return here(<><Burst ms={240} tint={e.shieldStyle==='praetorian'?gold:'#aeedff'}/><g className="world-pop"><path d="M-55 43L55 -43L8 4Z" fill={ivory} stroke={gold} strokeWidth="4"/></g></>);
    case 'minotaur':return <g>{here(<><Burst n={16} ms={95}/><g className="world-pop"><path d="M-9 13Q-57 17 -70 -51Q-46 -14 -8 -19L0 -6L8 -19Q46 -14 70 -51Q57 17 9 13L0 31Z" fill="#753221" stroke={gold} strokeWidth="4"/></g></>)}{e.stunned?.map(s=><g key={s} transform={at(boardPoint(s,flipped))}><Burst ms={780} n={6}/></g>)}</g>;
    case 'osiris':case 'revive':case 'anubis':case 'judgment':case 'cleopatra':
      return <g>{pts.map((p,i)=><g key={i} transform={at(p)}>
        {skill==='revive'?count(5).map(j=><g key={j} transform={'translate(0 '+(28-j*14)+') rotate('+(j%2?7:-7)+')'}><path className="world-band" style={delay(100+j*120)} d="M-35 0H35" stroke={ivory} strokeWidth="12"/></g>):
        <g transform={'translate(0 '+(p.y<100?39:-39)+') scale('+(skill==='osiris'?1:.68)+')'}><g className="world-pop" style={delay(skill==='cleopatra'?720:120+i*95)}>{skill==='cleopatra'?<g fill="#aa3673" stroke={gold} strokeWidth="2">{[-62,-31,0,31,62].map(a=><path key={a} transform={'rotate('+a+')'} d="M0 4Q-24 -21 0 -49Q24 -21 0 4Z"/>)}</g>:<Wings/>}</g></g>}
        <Burst ms={skill==='cleopatra'?720:skill==='judgment'?1030:520+i*90} tint={skill==='cleopatra'?'#ffadc9':gold}/>
      </g>)}</g>;
    default:return null;
  }
}
