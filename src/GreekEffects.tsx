import { type CSSProperties } from 'react';
import { ZEUS_HIT_MS, MINOTAUR_HIT_MS } from './skillTiming';
import './greekEffects.css';

export function ThunderHit({index}:{index:number}){
  const ms=ZEUS_HIT_MS+index*135;
  return <g style={{'--hit':ms+'ms'} as CSSProperties}>
    <path className="thunder-flash" fill="#fffdd5" stroke="#77eaff" strokeWidth="5" d="M-75 -33L-23 -25L-19 -73L9 -28L62 -63L31 -9L83 9L25 20L40 66L-7 32L-55 72L-32 12L-70 3L-29 -4Z"/>
    <g className="thunder-arc" stroke="#c6ffff" strokeWidth="4">
      <path d="M-21 -31L-47 -40L-36 -16L-52 -20L-37 14L-43 34L-18 29M14 37L43 44L35 25L54 27L42 9L53 -25L31 -21L35 -41L19 -32"/>
    </g>
  </g>;
}

export function ShockMark(){
  return <svg className="status-electric" viewBox="0 0 100 100">
    <g className="shock-arcs">
      <path d="M25 28L9 39L18 42L6 62L18 59L20 74M74 24L92 34L82 39L95 55L85 54L81 69"/>
      <path d="M23 32L6 51L17 50L10 69L27 64M73 33L89 30L83 46L94 51L79 65"/>
    </g>
    <path className="shock-bolt" d="M54 1H43L35 18H46L42 32L65 11H53L60 1Z"/>
  </svg>;
}

// The two contact points also anchor the cracks beneath the pieces.
export function slamContact(x:number,y:number,side:number){
  const edge=side<0 ? x===50 : x===750;
  const scale=edge ? .65 : y===50 ? .82 : 1;
  return {scale,hitX:side*(edge?32:52),hitY:y===750?36:48};
}

export function GroundSlam({dark,x,y}:{dark:boolean;x:number;y:number}){
  const outline=dark?'#173f4a':'#215262';
  const skin=dark?'#347989':'#f3efe6';
  const shade=dark?'#205462':'#b0cecc';
  const lift=y===50 ? 40 : 71;
  return <g style={{'--slam':MINOTAUR_HIT_MS+'ms'} as CSSProperties}>
    {[-1,1].map(side=>{
      const {scale,hitX,hitY}=slamContact(x,y,side);
      return <g key={side} transform={'translate('+hitX+' '+hitY+') scale('+side*scale+' '+scale+')'}
        style={{'--lift':-lift/scale+'px'} as CSSProperties} stroke={outline} strokeWidth="3" strokeLinejoin="round">
        <g className="slam-burst">
          <ellipse rx="39" ry="10" fill="none" stroke="#fff1ba" strokeWidth="4"/>
          <path d="M-9 0L-42 -30L-30 -6L-48 -10L-27 4L-8 3M5 0L37 -36L30 -10L56 -20L35 2L15 5Z" fill="#ffda84" stroke="#9e5524"/>
          <path d="M-18 2L-3 6L-11 20L5 12L15 33L12 12L29 17L17 4Z" fill="#523927" stroke="none"/>
        </g>
        {[-1,1].map(dir=><g key={dir} transform={"scale("+dir+" 1)"}>
          {[0,1,2].map(i=><g key={i} transform={"rotate("+(i*29-22)+")"}>
            <path className="slam-stone" style={{animationDelay:MINOTAUR_HIT_MS+i*32+"ms"}} d="M-5 -3L1 -7L6 -1L4 5L-4 3Z" fill={i===1?"#c79862":"#705244"} stroke="#392c2b" strokeWidth="1.5"/>
          </g>)}
        </g>)}
        <g className="slam-knuckles" fill={skin}>
          <path className="slam-streak" d="M-17 -59V-96M-3 -65V-116M13 -60V-88" stroke="#ffdf91" strokeLinecap="round"/>
          <g strokeLinecap="round" strokeWidth="2.8">
            <path fill={shade} d="M-13 -45Q-28 -44 -24 -34L-20 -28Q-23 -22 -17 -21L-9 -28Z"/>
            <path d="M-19 -39Q-26 -50 -12 -54Q-7 -57 0 -55L10 -55Q16 -55 18 -48L22 -37Q26 -27 22 -17L17 -6Q14 0 6 0L-6 -2Q-22 -4 -16 -15Q-24 -19 -19 -28Q-24 -34 -19 -39Z"/>
            <path fill={shade} stroke="none" d="M12 -51Q23 -34 17 -24L12 -13Q8 -4 -9 -4L6 -1Q14 0 17 -9L21 -19Q25 -32 18 -43Z"/>
            <path fill="none" d="M-19 -39Q-10 -43 1 -42L7 -46M-19 -28Q-9 -26 0 -29L9 -32M-16 -15Q-7 -12 1 -16L10 -18"/>
            <path fill="none" strokeWidth="2" d="M1 -42L3 -48M0 -29L5 -28M1 -16L5 -14"/>
          </g>
        </g>
      </g>;
    })}
  </g>;
}

export function GloryAward({wreath}:{wreath?:React.ReactNode}){
  return <g className={wreath?'olympic-award bonus':'olympic-award'}>
    {wreath}
    <g transform={wreath?'translate(0 -8)':'translate(0 -25) scale(.65)'} fill="#ffcf54" stroke="#603618" strokeWidth="3">
      <path d="M-15 -15H-27Q-26 5 -10 4M15 -15H27Q26 5 10 4" fill="none" strokeWidth="5"/>
      <path d="M-17 -21H17Q17 5 4 9V16L14 20V24H-14V20L-4 16V9Q-17 5 -17 -21Z"/>
      <path d="M-10 -15Q-10 -3 -5 0" fill="none" stroke="#fff9cd" strokeWidth="4"/>
    </g>
  </g>;
}
