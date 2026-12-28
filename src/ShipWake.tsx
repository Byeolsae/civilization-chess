import { useId, type CSSProperties } from 'react';
import './shipWake.css';

// Local +X follows the charge. Clip the wake at the stern's starting edge.
export function ShipWake({length}:{length:number}){
  const id=useId();
  return <g className="ship-water">
    <defs>
      <linearGradient id={id+'-fade'} gradientUnits="userSpaceOnUse" x1="-47" x2="53">
        <stop stopColor="white" stopOpacity="0"/><stop offset="1" stopColor="white"/>
      </linearGradient>
      <mask id={id} maskUnits="userSpaceOnUse" x="-47" y="-78" width={length+110} height="156">
        <rect x="-47" y="-78" width={length+110} height="156" fill={`url(#${id}-fade)`}/>
      </mask>
      <linearGradient id={id+'-sea'}>
        <stop stopColor="#0d566d" stopOpacity="0"/>
        <stop offset=".76" stopColor="#007e99" stopOpacity=".47"/>
        <stop offset=".9" stopColor="#63ebf5" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <ellipse className="ship-tension" rx="45" ry="38" stroke="#dcffff" strokeWidth="3" fill="none"/>
    <g mask={`url(#${id})`}>
      <g className="ram-wake">
        <g className="ship-wash">
          <path d="M-355 -42Q-105 -62 28 -21V21Q-105 62 -355 42Z" fill={`url(#${id}-sea)`}/>
          {[-1,1].map(s=><g key={s} transform={`scale(1 ${s})`}>
            <path fill="#40d5e5" d="M40 1Q18 58 -192 47Q-42 33 -12 23L-33 34Q8 30 40 1"/>
            <path fill="#edffff" d="M43 3Q28 44 -106 44Q-58 39 -44 30L-52 36Q-17 32 -9 24L-16 32Q22 26 43 3"/>
            <path className="ship-streak" d="M-42 19L-201 27 M-78 48L-277 47 M-92 10L-300 8" stroke="#bafcff" strokeWidth="3" fill="none" strokeLinecap="round"/>
            {[0,1,2,3,4,5,6,7].map(i=><ellipse key={i} cx={14-i*13} cy={23+i*3} rx={6-i*.35} ry={2+i%3}
              fill="#f2ffff" className="ship-froth" style={{animationDelay:-i*41+'ms'}}/>)}
          </g>)}
        </g>
      </g>
    </g>
  </g>;
}

export function HullImpact(){
  return <>
    {[-1,1].map(side=><g key={side} transform={`scale(1 ${side})`}>
      <path className="ship-split" fill="#513225" stroke="#ffda91" strokeWidth="1.5"
        d="M1 0L-22 39 -35 41 -31 49 -82 92 -44 49 -61 52 -37 39 -40 35 -25 32Z"/>
      <path className="ship-surf" fill="#b3faff" d="M1 2Q-8 39 -84 62Q-48 61 -33 46Q-24 64 -69 91Q-26 82 -17 53Q-4 60 -32 113Q2 86 1 2Z"/>
      {Array.from({length:9},(_,i)=><g key={i} transform={`rotate(${-i*9-8})`}>
        <path className="ship-debris" style={{'--throw':-(73+i*41%84)+'px','--twist':(i%2?124:-68)+'deg'} as CSSProperties}
          fill={i%3?'#fffad4':'#96512a'} stroke={i%3?'#81dbea':'#53312b'} strokeWidth="1.5"
          d={i%3?'M-8 0Q-12 -7 -1 -4L10 0 -4 3Z':'M-9 -5L4 -7 10 1 2 6 -6 3Z'}/>
      </g>)}
    </g>)}
  </>;
}
