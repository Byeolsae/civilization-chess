import type { CSSProperties } from 'react';
import './legion.css';

const crack = 'M5 -35L-5 -14 5 -7 -6 8 2 14 -6 35';

function Scutum({spent=false}:{spent?:boolean}) {
  return <g strokeLinejoin="round">
    <path d="M-26 -30Q0 -40 26 -30V30Q0 40 -26 30Z" fill="#50212a" stroke="#43212a" strokeWidth="5"/>
    <path d="M-25 -29Q0 -39 25 -29V29Q0 39 -25 29Z" fill={spent?'#615958':'#a52136'} stroke={spent?'#bcb6a9':'#ffda80'} strokeWidth="4"/>
    {spent ? <path d={crack} fill="none" stroke="#e6d9bb" strokeWidth="5"/> : <>
      <path d="M0 -31L5 -6 21 -20 16 -5 22 -6 7 3 19 15 9 12 0 31 -9 12 -19 15 -7 3 -22 -6 -16 -5 -21 -20 -5 -6Z" fill="#ffd36f"/>
      <circle r="9" fill="#6c2930" stroke="#ffe59e" strokeWidth="2"/>
      <circle r="5" fill="#ffdb7b"/>
    </>}
  </g>;
}

export function LegionBadge({spent}:{spent:boolean}){
  return <svg viewBox="-32 -40 64 80" aria-hidden="true"><Scutum spent={spent}/></svg>;
}

export function LegionEffect({impact}:{impact?:number}){
  if (impact===undefined) return <g className="legion-ready">
    <path d="M-47 34H47" stroke="#ffdf90" strokeWidth="4"/>
    <Scutum/>
  </g>;
  return <g className="legion-block" style={{'--hit':impact+'ms'} as CSSProperties}>
    <g className="legion-raise">
      <g className="legion-brace">
        <Scutum/>
        <path className="legion-crack" d={crack} stroke="#fff4cc" strokeWidth="4" fill="none"/>
      </g>
    </g>
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
      {[-42,-15,14,39].map(angle=><g key={angle} transform={`rotate(${angle})`}>
        <path className="legion-spark" d="M23 0L34 -3 50 0 34 3Z" fill="#fff3ac"/>
      </g>)}
    </g>)}
  </g>;
}
