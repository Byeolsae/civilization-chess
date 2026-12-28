import type { CSSProperties } from 'react';
import './philosophy.css';

const parts = ['M-9 -6C-9 -13 -3 -16 3 -14', 'M3 -14C12 -12 12 -4 4 0', 'M4 0Q0 2 0 5', 'M0 13v.2'];
const drift = [[-19,-12, -55],[21,-7,68],[13,22,44],[-11,26,-32]];

function Question({split=false}:{split?:boolean}){
  return <g transform="rotate(-13)" strokeLinecap="round" fill="none">
    {['#142339','#fff193'].map((stroke,i)=><g key={stroke} stroke={stroke} strokeWidth={i?6:11}>
      {parts.map((d,j)=><path key={j} d={d} className={split?'philosophy-shard':undefined}
        style={split?{ '--dx':drift[j][0]+'px','--dy':drift[j][1]+'px','--spin':drift[j][2]+'deg' } as CSSProperties:undefined}/>)}
    </g>)}
  </g>;
}

export function PhilosophyQuestion(){
  return <svg className="philosophy-question" viewBox="0 0 100 100">
    <g transform="translate(22 24)">
      <g className="philosophy-pop"><Question/></g>
      <path className="philosophy-ticks" d="M17 -10l6 -5 M20 0l8 1 M14 10l5 6" stroke="#fff193" strokeWidth="4"/>
    </g>
  </svg>;
}

export function PhilosophyAnswer({reduced}:{reduced:boolean}){
  return <g className="philosophy-answer" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <g transform="translate(-28 -26)">
      <g className="philosophy-crack"><Question split/></g>
      <path className="philosophy-check" d="M-10 0L-3 7 11 -9" stroke="#102733" strokeWidth="10"/>
      <path className="philosophy-check" d="M-10 0L-3 7 11 -9" stroke="#fff193" strokeWidth="5"/>
    </g>
    {reduced&&<>
      <path className="philosophy-link" d="M-22 -26Q0 -46 30 -30" pathLength="1" stroke="#fff193" strokeWidth="3"/>
      <g transform="translate(31 -31)">
        <g className="philosophy-dial">
          <circle r="18" fill="#121923" stroke="#ffe09a" strokeWidth="2"/>
          <circle r="14" stroke="#ffd774" strokeWidth="3" strokeDasharray="2 9"/>
          <g className="philosophy-rewind">
            <path d="M0 -10V0L6 3" stroke="#fff9dc" strokeWidth="3.5"/>
            <path d="M19 11A22 22 0 1 0-19 11L-26 8M-19 11L-18 3" stroke="#ffdc72" strokeWidth="3.5"/>
          </g>
        </g>
      </g>
      <g transform="translate(-15 -30)">
        <g className="philosophy-minus">
          {['#172437','#fff193'].map((stroke,i)=><path key={stroke} d="M-13 0H-4 M3 -5L9 -10V10 M4 10H14"
            stroke={stroke} strokeWidth={i?4.5:9}/>)}
        </g>
      </g>
    </>}
  </g>;
}
