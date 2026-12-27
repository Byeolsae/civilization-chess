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

export function CitizenCrown({file}:{file:number}){
  return <svg className="citizen-crown" viewBox="0 0 100 100" style={{animationDelay:file*67+'ms'}} aria-hidden="true">
    <path d="M26 7L39 16L50 2L61 16L74 7L68 29H32ZM33 34H67" fill="#ffdb71" stroke="#68421e" strokeWidth="3" strokeLinejoin="round"/>
    <path d="M50 12L55 19L50 25L45 19Z" fill="#18677c"/>
  </svg>;
}

export function GroundSlam(){
  return <g style={{'--slam':MINOTAUR_HIT_MS+'ms'} as CSSProperties}>
    <g className="minotaur-fist" stroke="#502819" strokeLinejoin="round" strokeWidth="4" fill="#e3974f">
      <path d="M-23 -57H24V-19H-23Z" fill="#9b432b"/>
      <path d="M-28 -49H29V-32H-28Z" fill="#ffda86"/>
      <path d="M-31 -28L-17 -33H22L33 -22V5L23 14H-23L-33 4Z"/>
      {[-28,-13,2,17].map((x,i)=><rect key={x} x={x} y={-13} width="15" height={i===3?23:28} rx="6" fill="#ffcd7b"/>)}
      <path d="M-28 -24L-7 -26Q6 -21 -3 -12L-18 -9L-23 0Q-42 6 -39 -12Z"/>
    </g>
    <g className="slam-burst" stroke="#74351f" strokeWidth="3" fill="#ffda84">
      <path d="M-24 18L-70 -12L-58 11L-95 7L-46 26L-67 36L-14 23M24 18L70 -12L58 11L95 7L46 26L67 36L14 23"/>
      <path fill="#582617" d="M-34 20L-9 24L-24 37L-11 36L-21 56L7 31L21 37L14 26L34 20Z"/>
    </g>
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
