import { LegionEffect } from './Legion';
import { roadArc } from './passiveVisuals';
import type { AbilityGame } from './AbilityGame';
import { GloryAward, GroundSlam, ThunderHit } from './GreekEffects';
import { useId, type CSSProperties } from 'react';
import { boardPoint, impactPoint, type SkillEffect } from './skillEffectEvents';
import { ROAD_TILE_MS, ROAD_LEAP_MS, NILE_TRAVEL_MS, SPHINX_HIT_MS, MINOTAUR_HIT_MS, TROJAN_RAMP_MS, TROJAN_TRAVEL_MS, BALLISTA_HIT_MS, BALLISTA_LAUNCH_MS, POSEIDON_WAVE_MS } from './skillTiming';
import './worldEffects.css';

type Point = {x:number;y:number};
const at=({x,y}:Point)=>'translate('+x+' '+y+')';
const delay=(ms:number)=>({animationDelay:ms+'ms'});
const count=(n:number)=>Array.from({length:n},(_,i)=>i);
const angle=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
const gold='#ffdc85', red='#9d2933', ivory='#fff9dc';

function Burst({ms=0,tint=gold,n=10}:{ms?:number;tint?:string;n?:number}){
  return <g fill={tint} stroke="#512e29" strokeWidth=".8">
    {count(n).map(i=><g key={i} transform={'rotate('+360*i/n+')'}>
      <path className="world-shard" style={delay(ms+17*(i%3))} d={i%2?'M-3 -32L0 -56L3 -32L0 -24Z':'M-4 -28L2 -42L5 -32L1 -24Z'}/>
    </g>)}
  </g>;
}
function pyramidBounds(tiles:Point[]) {
  // Placement at an edge can protect a 2×2 or 2×3 area.
  const xs = tiles.map(p=>p.x), ys = tiles.map(p=>p.y);
  const left = Math.min(...xs)-45, right = Math.max(...xs)+45;
  const top = Math.min(...ys)-45, bottom = Math.max(...ys)+45;
  const bounds = {x:left,y:top,width:right-left,height:bottom-top,rx:9};
  return {left,right,top,bottom,bounds};
}

export function PyramidBorders({game,flipped,playing=[]}:{
  game:AbilityGame;flipped:boolean;playing?:SkillEffect[];
}) {
  const zones = game.state.zones.filter(z=>z.kind==='pyramid');
  if (!zones.length) return null;
  return <svg className="pyramid-borders" viewBox="0 0 800 800" aria-hidden="true">
    {zones.map(zone=>{
      const forming = playing.some(e=>e.skill==='pyramid' && e.to===zone.center);
      return <PyramidRim key={zone.id} forming={forming} tiles={zone.squares.map(s=>boardPoint(s,flipped))}/>;
    })}
  </svg>;
}

function PyramidRim({tiles,forming}:{tiles:Point[];forming:boolean}) {
  const {left,right,top,bottom,bounds} = pyramidBounds(tiles);
  return <g className={forming ? "pyramid-rim is-forming" : "pyramid-rim"} fill="none">
      <rect {...bounds} stroke="#8a5726" strokeWidth="5"/>
      <rect {...bounds} stroke={gold} strokeWidth="3"/>
      <rect x={left+6} y={top+6} width={right-left-12} height={bottom-top-12} rx="5" stroke="#fff2b0" strokeWidth="1.5"/>
      {[left,right].flatMap((x,i)=>[top,bottom].map((y,j)=>
        <g key={i*2+j} transform={`translate(${x} ${y}) scale(${i?-1:1} ${j?-1:1})`}>
          <path fill="#15494a" stroke={gold} strokeWidth="2" d="M0 38V0H38L19 8 8 19Z"/>
          <path fill="#ffd76e" d="M6 6L23 10 10 23Z"/>
          <path fill="#147679" stroke="#fff4ae" strokeWidth="2" d="M11 11L24 15 28 28 15 24Z"/>
        </g>))}
    </g>;
}

function PyramidBlessing({center,tiles}:{center:Point;tiles:Point[]}) {
  const clip = useId();
  const {bounds} = pyramidBounds(tiles);
  return <g className="pyramid-rite">
    <defs><clipPath id={clip}><rect {...bounds}/></clipPath></defs>
    <g clipPath={`url(#${clip})`}>
      <g transform={at(center)}>
        <g className="pyramid-rays">
          {count(16).map(i=><path key={i} transform={`rotate(${i*22.5})`}
            fill={i%2?'#fff5b4':'#ffc844'} d="M0 0L-13 -255H13Z"/>)}
        </g>
      </g>
      <rect {...bounds} className="pyramid-wave" fill="#ffd24a" fillOpacity=".14" stroke="#fff4b1"
        strokeWidth="4" style={{transformOrigin:`${center.x}px ${center.y}px`}}/>
    </g>
  </g>;
}

function RoadConstruction({tiles}:{tiles:Point[]}) {
  const horizontal = new Set(tiles.map(p=>p.x)).size>2;
  const start = Math.min(...tiles.map(p=>horizontal?p.y:p.x))-50;
  return <g transform={horizontal?`translate(0 ${start})`:`translate(${start+200} 0) rotate(90)`}>
    <g className="road-front" style={{animationDuration:ROAD_TILE_MS*8+'ms'}}>
      <g className="road-dust">
        {count(24).map(i=><ellipse key={i} cx={-8-i*13%30} cy={i*8+8} rx={13+i%4*3} ry={10+i%5}
          fill={i%3?'#e7c596':'#fce5b1'} opacity=".46"/>)}
      </g>
      {[7,193].map(y=><g key={y} transform={`translate(0 ${y})`}>
        <path d="M-91 0L-9 -3 0 0 -9 3Z" fill="#ffec9a"/>
        <path d="M-19 0L-9 -8 3 0 -9 8Z" fill="#ffdc78" stroke="#fff9dc" strokeWidth="2"/>
      </g>)}
      {count(14).map(i=><path key={i} transform={`translate(${-i*23%59} ${13+i*29%175})`}
        fill={i%3?'#fff5cd':'#72553a'} d="M-4 0L0 -3 4 0 0 3Z"/>)}
    </g>
  </g>;
}

function RoadLeap({from,to}:{from:Point;to:Point}) {
  const arc = roadArc(from,to);
  const sweep = `M${from.x} ${from.y+23}Q${(from.x+to.x)/2+arc.x*2} ${(from.y+to.y)/2+23+arc.y*2} ${to.x} ${to.y+23}`;
  return <g className="road-leap" style={{'--road-flight':ROAD_LEAP_MS+'ms'} as CSSProperties}>
    <g className="road-trail" fill="none" strokeLinecap="round">
      <path d={sweep} pathLength="100" stroke={red} strokeWidth="7"/>
      <path d={sweep} pathLength="100" stroke={gold} strokeWidth="3"/>
    </g>
    <g transform={at(to)}>
      <g className="road-arrival">
        <ellipse cy="28" rx="39" ry="12" stroke={gold} strokeWidth="3" fill="none"/>
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
          <path d="M17 37Q48 25 36 -14" stroke="#8b3821" strokeWidth="3" fill="none"/>
          {count(4).map(i=><path key={i} transform={`rotate(${i*16-14})`} d="M38 5Q28 -1 31 -12Q41 -6 38 5ZM39 5Q40 -7 49 -10Q50 0 39 5Z" fill={gold} stroke="#87511c" strokeWidth="1.2"/>)}
        </g>)}
      </g>
    </g>
  </g>;
}

function NileFlow({from,to}:{from:Point;to:Point}){
  const direction = Math.sign(to.x-from.x);
  return <g transform={`translate(${from.x} ${from.y+32}) scale(${direction} 1)`}
    className="nile-flow" style={{'--nile-travel':NILE_TRAVEL_MS+'ms'} as CSSProperties}>
    <g className="nile-current">
      <path fill="#116b83" d="M-32 1Q-5 -12 23 -6T75 -7Q102 -14 123 1Q108 14 67 9T9 8Q-15 10 -32 1Z"/>
      <path fill="#29baba" d="M-29 1C14 -13 32 9 67 -3Q95 -13 117 2C70 -4 73 16 31 6Q4 0 -29 1Z"/>
      <path fill="none" stroke="#bafbf1" strokeWidth="2" strokeLinecap="round" d="M-18 3Q0 -1 22 3T55 5M52 -2Q76 -9 91 -7"/>
    </g>
    <g className="nile-rider">
      <g className="nile-crest">
        <path fill="#136487" d="M-42 5Q-11 0 11 -3Q35 -6 33 -21Q51 -7 33 7Q5 21 -42 5Z"/>
        <path fill="#29c4c0" d="M-36 6Q-8 9 8 2Q35 1 36 -15Q42 -3 29 5Q6 16 -36 6Z"/>
        <path fill="#dcfff3" d="M-41 5Q-16 7 -6 2Q3 -2 12 -1Q30 -4 30 -14Q25 -12 25 -17Q30 -25 36 -17Q42 -10 32 -4Q30 1 21 1Q13 6 6 3Q-15 12 -41 5Z"/>
        <path fill="none" stroke="#a9fff4" strokeWidth="2" strokeLinecap="round" d="M-25 9Q-5 14 15 8M23 7L30 4"/>
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
          {[0,1,2].map(i=><circle key={i} className="nile-drop" cx={23+i*4} cy="-5" r={3-i*.5}
            fill={i===1?'#26b9bf':'#f0ffff'} style={delay(85+i*80+(side===1?100:0))}/>)}
        </g>)}
      </g>
    </g>
    <g transform="translate(100 3)" fill="none" strokeWidth="2.5">
      <ellipse className="nile-ring" rx="43" ry="12" stroke="#107c8c"/>
      <ellipse className="nile-ring" rx="36" ry="9" stroke="#d7fff8" style={delay(NILE_TRAVEL_MS+60)}/>
    </g>
  </g>;
}
function SphinxWard({from,to,ranged}:{from:Point;to:Point;ranged:boolean}){
  const hit = ranged ? BALLISTA_HIT_MS : SPHINX_HIT_MS;
  const direction = angle(to,from);
  const distance = Math.hypot(from.x-to.x,from.y-to.y) || 1;
  const contact = {x:(from.x-to.x)*47/distance,y:(from.y-to.y)*47/distance};
  return <g transform={at(to)} className="sphinx-ward" style={{'--ward-hit':hit+'ms'} as CSSProperties}>
    <g transform={`rotate(${direction})`}>
      <g className="sphinx-barrier">
        <path d="M-21 -41A46 46 0 1 1 -21 41" fill="none" stroke="#ffe199" strokeWidth="2" strokeDasharray="3 7"/>
        <path d="M2 -50A50 50 0 0 1 2 50Q82 0 2 -50Z" fill="#166268" stroke="#ffda79" strokeWidth="2"/>
        <path d="M29 -38Q68 0 29 38" stroke="#a3fff0" strokeWidth="3" fill="none"/>
      </g>
      <g transform="translate(49 0)">
        {[-72,-43,-15,15,43,72].map(a=><g key={a} transform={`rotate(${a})`}>
          <path className="sphinx-ray" fill={Math.abs(a)===43?'#93ffed':'#ffea97'} d="M14 0L35 -5 61 0 35 5Z"/>
        </g>)}
      </g>
    </g>
    <g transform={at(contact)+" scale(.86)"}>
      <g className="sphinx-eye" strokeLinejoin="round">
        <path fill="#102840" stroke={gold} strokeWidth="2" d="M-30 -6Q-12 -26 26 -13L32 -16 28 -7Q-8 -16 -30 -6ZM-11 5L-9 25 0 15 0 5ZM3 8Q18 32 28 17Q30 9 23 11Q28 19 18 17L11 7Z"/>
        <path d="M-33 0Q-5 -24 27 -3L36 0 26 3Q-3 24 -33 0Z" fill="#fbecb2" stroke="#122d42" strokeWidth="3"/>
        <circle r="11" fill="#19a89c" stroke="#113046" strokeWidth="2"/>
        <circle r="6" fill="#0b1c34"/><circle cx="-3" cy="-4" r="2.7" fill="white"/>
      </g>
    </g>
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
const awardTransform="translate(0 -20) scale(.6)";
function DemocracyCrown(){
  return <g transform={awardTransform}>
    <Laurel/><path fill={gold} stroke="#764524" strokeWidth="2" d="M-24 -13L-13 0L0 -20L13 0L24 -13L18 17H-18Z"/>
  </g>;
}

export function CitizenCrown({file}:{file:number}){
  return <svg className="citizen-crown" viewBox="-50 -50 100 100" style={{animationDelay:file*67+"ms"}} aria-hidden="true">
    <DemocracyCrown/>
  </svg>;
}

function Lightning({points,blocked,intercepted}:{points:Point[];blocked:boolean;intercepted:boolean}){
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
        {!(intercepted && i===points.length-1) && <g transform={at(p)}>{!blocked&&<ThunderHit index={i}/>}{blocked?<g className="world-pop" style={delay(ms+70)}><path d="M-42 -12Q0 -53 42 -12V7Q29 36 0 42Q-29 36 -42 7Z" fill="#07536499" stroke={gold} strokeWidth="5"/><path d="M-19 4Q0 -14 19 4Q0 22 -19 4Z" fill={gold}/><circle cy="4" r="6" fill="#0c4653"/></g>:<Burst ms={ms+80} tint="#b9ffff"/>}</g>}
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
  // Both directions use the same path from the pawn square to the horse.
  return <g className={boarding?"trojan-boarding":"trojan-deploy"} style={{"--ramp":TROJAN_RAMP_MS+"ms","--travel":TROJAN_TRAVEL_MS+"ms"} as CSSProperties}>
    <g transform={at(from)}>
      <g transform={"rotate("+angle(from,to)+") scale("+Math.hypot(to.x-from.x,to.y-from.y)/100+" 1)"}><g className="world-ramp">
        <path d="M31 0H69" stroke="#744128" strokeWidth="8" strokeLinecap="round"/>
        <path d="M31 0H69" stroke="#f1ca87" strokeWidth="3" strokeLinecap="round"/>
      </g></g>
    </g>
    <g transform={at(to)}><g className="world-cargo" style={{'--x':from.x-to.x+'px','--y':from.y-to.y+'px'} as CSSProperties}>
      {pawn&&<image href={pawn} x="-43" y="-43" width="86" height="86"/>}
    </g></g>
  </g>;
}
function SandVortex({center}:{center:Point}){
  const lean = center.x === 50 ? -19 : center.x === 750 ? 19 : 0;
  const column = center.y === 50 ? "translate(0 28) scale(.73 .61)" : "translate(0 9) scale(.88 .72)";
  return <g transform={at(center)} className="set-summon">
    <g className="set-drift">
      <g className="set-sweep">
        {[0,120,240].map(angle=><g key={angle} transform={'rotate('+angle+')'}>
          <path fill="#b46b2a" opacity=".5" d="M-5 -118C82 -137 155 -47 116 49Q84 98 32 102C115 67 140 -59 -5 -118Z"/>
          <path fill="#ffe2a0" d="M-21 -121C53 -141 135 -85 124 22C118 -71 57 -123 -21 -121Z"/>
        </g>)}
      </g>
    </g>
    <g transform={column + " translate(0 34) skewX(" + lean + ") translate(0 -34)"}>
    <g className="set-column">
      <path d="M-78 -85Q-60 -54 -36 -46C-20 -20 -6 -21 -14 11Q-14 25 0 34Q13 19 12 4Q13 -16 39 -30Q65 -48 80 -85Z" fill="#b26930" opacity=".78"/>
      <path d="M-80 -84C-67 -112 64 -114 80 -84C55 -59 -55 -56 -80 -84Z" fill="#9c5625"/>
      <path d="M-53 -86C-36 -102 43 -100 54 -83C25 -93 -28 -93 -53 -86Z" fill="#f3bd69"/>
      <path d="M-87 -91C-76 -55 68 -68 83 -92C75 -45 -58 -16 -87 -91Z" fill="#f6c575"/>
      <path d="M-81 -82C-53 -59 47 -64 81 -89C59 -61 -56 -50 -81 -82Z" fill="#fff0b1"/>
      <path d="M67 -63C36 -29 -56 -55 -53 -65C-47 -28 40 -22 67 -63Z" fill="#d88437"/>
      <path d="M-59 -56C-20 -31 62 -66 62 -60C54 -33 -7 -12 -36 -29Z" fill="#ffda88"/>
      <path d="M-45 -38Q-23 -29 34 -43C4 -29 -26 -24 -45 -38Z" fill="#ffeab0"/>
      <path d="M43 -34C24 -13 -14 -29 -35 -17Q-24 0 23 0Z" fill="#cd7934"/>
      <path d="M-31 -23Q18 -21 42 -37C35 -18 13 -17 0 -7Q-12 3 6 24Q-20 11 -16 -6Z" fill="#f6be67"/>
      <path d="M-34 -21Q-13 -6 21 -20Q9 -9 -18 -6Z" fill="#fff1ba"/>
      <path d="M22 -6Q-15 0 0 33L-12 28Q-30 4 22 -6Z" fill="#ffe09a"/>
      {[
        'M94 -101C99 -67 -80 -43 -94 -84',
        'M77 -64C46 -37 -39 -16 -64 -41',
        'M40 -29Q11 -5 -36 2',
        'M27 -4Q-20 12 -2 31'
      ].map((d,i)=><path key={i} className="set-gust" d={d} pathLength="1" style={delay(-i*135)}
        stroke="#fff1bb" strokeWidth={4-i*.6} fill="none" strokeLinecap="round"/>)}
    </g>
    </g>
    {count(30).map(i=><g key={i} transform={'rotate('+i*137.5+')'}>
      <path className="set-grain" style={{animationDelay:100+(i%7)*54+'ms','--reach':(94+i*17%65)+'px'} as CSSProperties}
        d={i%3?'M-3 -2L3 -3L5 1L0 3Z':'M-6 0L0 -4L5 1L-2 5Z'}
        fill={i%2?'#ffde91':'#bc7335'}/>
    </g>)}
  </g>;
}
function Seal({kind}:{kind:string}){
  if(kind==='legion')return <g stroke={gold} strokeWidth="3" fill={red}>
    <path d="M-25 -33Q0 -42 25 -33V29L0 40L-25 29Z"/>
    <path fill={gold} stroke="none" d="M0 -33L5 -6L22 -22L15 -4L22 -1L4 6L0 34L-4 6L-22 -1L-15 -4L-22 -22L-5 -6Z"/>
    <circle r="8" fill="#773033"/>
  </g>;
  if(kind==="answer")return <path d="M-17 0L-3 15L18 -16" stroke="#ffed88" strokeWidth="8" fill="none"/>;
  return null;
}

export function WorldEffect({effect:e,flipped,pawn}:{effect:SkillEffect;flipped:boolean;pawn?:string}){
  const from=boardPoint(e.from,flipped),to=impactPoint(e,flipped);
  const pts=e.squares.map(s=>boardPoint(s,flipped));
  const skill=e.skill;
  const here=(node:React.ReactNode)=><g transform={at(to)}>{node}</g>;
  switch(skill){
    case 'zeus':{
      if(e.legionBlock && !e.squares.includes(e.legionBlock))pts.push(boardPoint(e.legionBlock,flipped));
      return <Lightning points={pts} blocked={!!e.blocked} intercepted={!!e.legionBlock}/>;
    }
    case 'poseidon':return <Tide direction={(e.direction??0)^(flipped?1:0)} to={to}/>;
    case 'trojan':case 'deploy':return <Embark from={from} to={to} boarding={skill==='trojan'} pawn={pawn}/>;
    case 'set':return <SandVortex center={to}/>;
    case 'twelve-tables':return <g transform="translate(400 400)"><g className="world-pop">
      {count(12).map(i=><g key={i} transform={'translate('+((i%6-2.5)*39)+' '+(i<6?-31:31)+')'}>
        <path d="M-17 -28H17V28H-17Z" fill={red} stroke={gold} strokeWidth="2"/>
        <path d="M-10 -14H10M-10 -5H10M-10 4H5" stroke={gold} strokeWidth="3"/>
      </g>)}<Seal kind="legion"/></g><Burst ms={280}/></g>;
    case 'nile':return <NileFlow from={from} to={to}/>;
    case 'roads':return pts.length>1 ? <RoadConstruction tiles={pts}/> : <RoadLeap from={from} to={to}/>;
    case 'pyramid':return <PyramidBlessing center={to} tiles={pts}/>;
    case 'sphinx':return <SphinxWard from={from} to={to} ranged={!!e.ranged}/>;
    case 'legion':return <g>{pts.map((p,i)=><g key={i} transform={at(p)}><LegionEffect impact={e.legionHitMs}/></g>)}</g>;
    case 'democracy':case 'answer':
      return <g>{skill==='democracy'&&here(<Burst/>)}{pts.map((p,i)=><g key={i} transform={at(p)}>
        <g className="world-pop" style={delay(Math.min(5,i)*55)}>
          {skill==='democracy'?<DemocracyCrown/>:<Seal kind={skill}/>}
        </g>
      </g>)}</g>;
    case 'glory':return here(<GloryAward/>);
    case 'olympics':return here(<g transform={awardTransform}>
      <GloryAward wreath={<Laurel/>}/>
      <Burst ms={515} n={12}/>
    </g>);
    case 'ballista':return <g>
      {here(<g className="world-sight" style={{animationDuration:BALLISTA_HIT_MS+"ms"}}><circle r="42" stroke={red} strokeWidth="4" fill="none"/><path d="M-51 0H-27M51 0H27M0 -51V-27M0 51V27" stroke={gold} strokeWidth="6"/></g>)}
      <g transform={at(from)+' rotate('+angle(from,to)+')'}>
        <path d={'M20 0H'+Math.hypot(to.x-from.x,to.y-from.y)} className="world-route" style={{...delay(BALLISTA_LAUNCH_MS),animationDuration:'420ms'}} pathLength="1" stroke="#fff1bc" strokeWidth="5"/>
        <Burst ms={BALLISTA_LAUNCH_MS} n={6}/>
      </g>{!e.blocked&&here(<Burst ms={BALLISTA_HIT_MS} n={15}/>)}</g>;
    case 'guard-block':return here(<g className="world-pop" style={delay(240)}><Laurel/><path transform="translate(0 -38) scale(.5)" fill={gold} stroke={red} strokeWidth="3" d="M0 -9L-70 -30L-52 -7L-29 1L-48 4L-30 15L-9 10L0 28L9 10L30 15L48 4L29 1L52 -7L70 -30L4 -16L14 -23L0 -29L-8 -25Z"/></g>);
    case 'shield':if(e.shieldStyle==='sparta')return null;return here(<><Burst ms={240} tint={e.shieldStyle==='praetorian'?gold:'#aeedff'}/><g className="world-pop"><path d="M-55 43L55 -43L8 4Z" fill={ivory} stroke={gold} strokeWidth="4"/></g></>);
    case 'minotaur':return <g>{here(<GroundSlam dark={e.minotaurOwner==="b"} x={to.x} y={to.y}/>)}{e.stunned?.map(s=><g key={s} transform={at(boardPoint(s,flipped))}><Burst ms={MINOTAUR_HIT_MS+650} n={6}/></g>)}</g>;
    default:return null;
  }
}
