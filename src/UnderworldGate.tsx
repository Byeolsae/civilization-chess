import { useId } from 'react';
import './underworldGate.css';

const gold='#ecc884', bronze='#ac7746', stone='#302940', ink='#110e20';
const sides=[-1,1];
const steps=Array.from({length:7},(_,i)=>i);

function Column(){
  return <g transform="translate(113 0)" strokeLinejoin="round">
    <path d="M-14 -111H14L18 115H-18Z" fill="#534663" stroke={ink} strokeWidth="4"/>
    <path d="M-11 -105L-14 109M-3 -105L-4 109M5 -105L6 109M12 -105L15 109" stroke="#241e37" strokeWidth="5"/>
    <path d="M-14 -105L-17 108M-6 -105L-7 108" stroke="#9785a7" strokeWidth="2"/>
    <path d="M-24 -129H24V-119L16 -108H-16L-24 -119ZM-19 104H19L24 118V126H-24V118Z" fill={stone} stroke={bronze} strokeWidth="3"/>
    <path d="M-19 -111H19M-16 -104H16M-19 105H19M-22 115H22" stroke={gold} strokeWidth="3"/>
    <g transform="translate(0 11)">
      <g className="underworld-fire">
        <path d="M-13 0C-29 -17 -9 -28 -15 -45Q-5 -41 -5 -31Q8 -47 1 -66C25 -45 8 -34 15 -26L21 -37Q29 -13 12 0Z" fill="#bd8aff"/>
        <path d="M-6 0Q-16 -8 -9 -25L-5 -17Q4 -25 4 -39C6 -23 20 -13 6 0Z" fill="#fdf1ff"/>
      </g>
      <path d="M-22 -3H22L15 9L5 14L0 33L-5 14L-15 9Z" fill={ink} stroke={gold} strokeWidth="2.5"/>
      <path d="M-18 2H18M-8 12H8" stroke={bronze} strokeWidth="3"/>
    </g>
  </g>;
}

function DoorLeaf(){
  return <g className="underworld-door">
    <rect width="94" height="254" y="-128" fill={ink} stroke={bronze} strokeWidth="4"/>
    <path d="M9 -113H79V111H9Z" fill={stone} stroke="#867293" strokeWidth="2"/>
    <path d="M44 -107L74 -78V76L44 105L14 76V-78Z" fill="#1b172b" stroke={bronze} strokeWidth="2.5"/>
    <path d="M44 -98L67 -75V72L44 94L21 72V-75Z" fill="none" stroke="#675675" strokeWidth="2"/>
    <path d="M44 -89L52 -64L44 -41L36 -64ZM44 85L50 58L44 29L38 58Z" fill={bronze}/>
    <path d="M44 -75V69" stroke={gold} strokeWidth="2"/>
    <path d="M44 -38L63 -3L44 31L25 -3Z" fill="#4a365d" stroke={gold} strokeWidth="2"/>
    <circle cx="44" cy="3" r="10" stroke={bronze} strokeWidth="4" fill="none"/>
    <circle cx="44" cy="-7" r="5" fill={gold}/>
    {[-102,100].map(y=><g key={y} transform={'translate(0 '+y+')'}>
      <circle cx="19" r="3" fill={gold}/><circle cx="69" r="3" fill={gold}/>
    </g>)}
    <path d="M3 -122V122" stroke={gold} strokeWidth="2"/>
  </g>;
}

function Pediment(){
  return <g strokeLinejoin="round">
    <path d="M-141 -127V-151L0 -211L141 -151V-127Z" fill={stone} stroke={bronze} strokeWidth="3"/>
    <path d="M-119 -153L0 -200L119 -153Z" fill={ink} stroke={gold} strokeWidth="2"/>
    <path d="M-152 -148L0 -214L152 -148M-144 -127H144" fill="none" stroke={gold} strokeWidth="5"/>
    {Array.from({length:12},(_,i)=><path key={i} transform={'translate('+(i*22-132)+' -148)'} d="M0 0H19V12H5V5H13" stroke={bronze} strokeWidth="3" fill="none"/>)}
    {sides.map(s=><g key={s} transform={'scale('+s+' 1)'}>
      <path d="M16 -159Q47 -157 71 -174Q55 -155 16 -155Z" fill={gold}/>
      {[0,1,2,3].map(i=><path key={i} transform={'translate('+i*9+' '+(-i*2)+')'} d="M24 -159Q21 -165 24 -172Q32 -168 29 -160Z" fill={gold}/>)}
    </g>)}
    <path d="M-19 -174Q-19 -193 0 -193Q19 -193 19 -174L16 -161L10 -159L8 -150H-8L-10 -159L-16 -161Z" fill="#f5dca8" stroke={ink} strokeWidth="3"/>
    <path d="M-14 -175L-3 -170Q-14 -158 -14 -175M14 -175L3 -170Q14 -158 14 -175M0 -166L-3 -160H3Z" fill={ink}/>
    <path d="M-4 -151V-156M4 -151V-156" stroke={ink} strokeWidth="2"/>
  </g>;
}

export function UnderworldGate(){
  const id=useId();
  return <g className="hades-gate">
    <defs>
      <clipPath id={id}><rect x="-89" y="-125" width="178" height="250"/></clipPath>
      <radialGradient id={id+'-mist'} cy="68%" r="62%">
        <stop stopColor="#b585ff"/><stop offset=".46" stopColor="#503381"/><stop offset="1" stopColor="#0d0a1e"/>
      </radialGradient>
    </defs>
    <g clipPath={'url(#'+id+')'}>
      <rect x="-90" y="-126" width="180" height="252" fill={'url(#'+id+'-mist)'}/>
      <circle cy="-44" r="28" fill="#d9bdff"/>
      <circle cy="-50" cx="6" r="24" fill="#281d48"/>
      {sides.map(s=><g key={s} transform={'scale('+s+' 1)'}>
        <path d="M0 44L25 16L37 19L53 -22L62 -11L90 -70V126H0Z" fill="#24193f"/>
        <path d="M0 52L24 42L51 13L69 19L90 -16V126H0Z" fill={ink}/>
      </g>)}
      <path d="M-12 44H12L87 123H-87Z" fill="#443067"/>
      {steps.map(i=><path key={i} d={'M-'+(13+i*i*2)+' '+(46+i*i*2)+'h'+(26+i*i*4)} stroke="#b899e7" strokeWidth={1+i*.36}/>)}
      {sides.map(s=><g key={s} transform={'scale('+s+' 1)'}><DoorLeaf/></g>)}
    </g>
    {sides.map(s=><g key={s} transform={'scale('+s+' 1)'}><Column/></g>)}
    <Pediment/>
    <path d="M-141 125H141V135H151V146H-151V135H-141Z" fill={stone} stroke={bronze} strokeWidth="3"/>
    <path d="M-141 125H141M-149 136H149" stroke={gold} strokeWidth="3"/>
  </g>;
}

export function UnderworldSeal(){
  return <g className="hades-seal">
    {sides.map(s=><g key={s} transform={'rotate('+s*25+')'}>
      {Array.from({length:13},(_,i)=><rect key={i} x={i*15-101} y={i%2?-4:-7} width="22" height={i%2?8:14} rx="6" fill={ink} stroke={i%2?bronze:gold} strokeWidth="3"/>)}
    </g>)}
    <circle r="35" fill={ink} stroke={gold} strokeWidth="3"/>
    <circle r="29" fill="#42265b" stroke={bronze} strokeWidth="2"/>
    <path d="M0 -25L18 0L0 25L-18 0Z" fill="#c69aff" stroke={gold} strokeWidth="2"/>
    <path d="M0 -25V25L-18 0Z" fill="#f4dcff"/>
    <path d="M0 -11L6 0L0 11L-6 0Z" fill="#512977"/>
  </g>;
}
