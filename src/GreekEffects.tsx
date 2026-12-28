import { useId, type CSSProperties } from 'react';
import { ZEUS_HIT_MS, MINOTAUR_HIT_MS } from './skillTiming';
import './greekEffects.css';

export function UnderworldDoors(){
  const arch=useId();
  return <>
    <defs><clipPath id={arch}><path d="M-87 110V-62C-87 -175 87 -175 87 -62V110Z"/></clipPath></defs>
    <g clipPath={'url(#'+arch+')'}>
      {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
        <g className="underworld-door">
          <rect y="-150" width="93" height="270" fill="#241938" stroke="#dcbeff" strokeWidth="4"/>
          <path d="M12 -112L74 -51V95H12ZM20 -87L65 -45V85H20Z" fill="#714c98" stroke="#c096eb" strokeWidth="2"/>
          <path d="M0 -46L35 -7L0 33" stroke="#dcbb89" fill="#362442" strokeWidth="4"/>
          <circle cx="13" cy="-6" r="6" fill="#ffde9a"/>
        </g>
      </g>)}
    </g>
  </>;
}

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

// Fist contact in the same 100-unit square used by the board fracture layer.
export function slamArm(x:number,y:number,side:number){
  const edge=side<0 ? x===50 : x===750;
  const scale=edge ? .35 : y===50 ? .69 : y===750 ? .88 : 1;
  const shoulder=edge ? 17 : 22;
  return {scale,shoulder,hitX:side*(shoulder+30*scale),hitY:7+45*scale};
}

export function GroundSlam({dark,x,y}:{dark:boolean;x:number;y:number}){
  const outline=dark?'#173f4a':'#215262';
  const skin=dark?'#347989':'#f3efe6';
  const shade=dark?'#205462':'#b0cecc';
  // Keep the outside fist inside the board even on a corner square.
  return <g style={{'--slam':MINOTAUR_HIT_MS+'ms'} as CSSProperties}>
    {[-1,1].map(side=>{
      const {scale,shoulder}=slamArm(x,y,side);
      return <g key={side} transform={'scale('+side+' 1)'}>
        <g transform={'translate('+shoulder+' 7) scale('+scale+')'} stroke={outline} strokeWidth="3" strokeLinejoin="round">
          <g transform="translate(30 45)">
            <g className="slam-burst">
              <ellipse rx="39" ry="10" fill="none" stroke="#fff1ba" strokeWidth="4"/>
              <path d="M-9 0L-42 -30L-30 -6L-48 -10L-27 4L-8 3M5 0L37 -36L30 -10L56 -20L35 2L15 5Z" fill="#ffda84" stroke="#9e5524"/>
              <path d="M-18 2L-3 6L-11 20L5 12L15 33L12 12L29 17L17 4Z" fill="#523927" stroke="none"/>
            </g>
          </g>
          <g className="slam-arms">
            <g className="slam-shoulder">
              <path d="M0 -7Q7 -18 21 -10Q40 -15 41 2Q40 15 24 11L7 12L0 8Z" fill={skin}/>
              <path d="M5 5Q15 9 23 3L35 8L24 10L7 11Z" fill={shade} stroke="none"/>
              <g transform="translate(30 0)">
                <g className="slam-elbow">
                  <path d="M-10 2Q-10 -10 1 -10Q15 -10 14 8L10 28H-10Z" fill={skin}/>
                  <path d="M-13 9H14L12 23H-12Z" fill="#bc803e"/>
                  <path d="M-13 10H14M-12 21H12" stroke="#ffe0a2" strokeWidth="4"/>
                  <path d="M0 10L5 15L0 21L-5 15Z" fill="#ffde88" strokeWidth="1.5"/>
                  <g transform="translate(0 31)">
                    <g className="slam-knuckles" fill={skin}>
                      <path d="M-16 -5L-9 -10H12L20 -3V9L14 14H-12L-17 8Z"/>
                      {[-15,-6,3,12].map((left,i)=><rect key={left} x={left} y="0" width="9" height={i===3?12:15} rx="3.5" strokeWidth="2.3"/>)}
                      <path d="M-14 -7L-5 -6Q2 -4 -3 2L-10 3L-13 8Q-21 10 -21 3L-20 -2Z" fill={shade} strokeWidth="2.5"/>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>;
    })}
  </g>;
}

export function GloryAward({bonus}:{bonus:boolean}){
  return <g className={bonus?'olympic-award bonus':'olympic-award'}>
    {bonus&&[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'} fill="#ffdf84" stroke="#825024" strokeWidth="1.5">
      <path d="M5 45Q55 27 36 -20" fill="none" stroke="#825024" strokeWidth="4"/>
      {[0,1,2,3,4,5].map(i=><path key={i} transform={'rotate('+(-21+i*18)+')'} d="M39 4Q29 -10 42 -17Q48 -8 39 4Z"/>)}
    </g>)}
    <g transform={bonus?'translate(0 -8)':'translate(0 -25) scale(.65)'} fill="#ffcf54" stroke="#603618" strokeWidth="3">
      <path d="M-15 -15H-27Q-26 5 -10 4M15 -15H27Q26 5 10 4" fill="none" strokeWidth="5"/>
      <path d="M-17 -21H17Q17 5 4 9V16L14 20V24H-14V20L-4 16V9Q-17 5 -17 -21Z"/>
      <path d="M-10 -15Q-10 -3 -5 0" fill="none" stroke="#fff9cd" strokeWidth="4"/>
    </g>
  </g>;
}
