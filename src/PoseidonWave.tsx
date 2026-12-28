import type { CSSProperties } from 'react';
import { POSEIDON_RISE_MS, POSEIDON_WAVE_MS, POSEIDON_WALL_MS, POSEIDON_RETURN_MS } from './skillTiming';
import './poseidonWave.css';

type Point = { x:number; y:number };

function Spray({x,wall=false}:{x:number;wall?:boolean}) {
  const delay = POSEIDON_RISE_MS + x * POSEIDON_WAVE_MS / 800;
  return <g transform={`translate(${x} 0) scale(${wall ? 1 : .62})`}
    style={{'--spray-delay':delay+'ms','--spray-time':(wall ? POSEIDON_RETURN_MS : 270)+'ms'} as CSSProperties}>
    <g className="poseidon-break">
      {[-1,1].map(side=><g key={side} transform={`scale(1 ${side})`}>
        <path fill="#18c6e8" d="M0 -12 Q-20 50 -116 39 Q-79 51 -85 70 Q-65 53 -51 65 Q-25 73 -45 112 Q-5 90 0 42Z"/>
        <path fill="#edffff" d="M0 0 Q-10 45 -101 41 Q-57 60 -27 40 Q-30 58 -66 82 Q-32 78 -22 60 Q-10 73 -32 105 Q0 84 0 38Z"/>
        <path fill="none" stroke="#92fffc" strokeWidth="4" d="M-17 18 Q-43 45 -131 13 M-6 69 Q-17 111 -63 118"/>
      </g>)}
    </g>
    {Array.from({length:18},(_,i)=><g key={i} transform={`rotate(${i*10-85})`}>
      <ellipse className="poseidon-bead" rx={5+i%5} ry={2+i%3} fill={i%3?'#efffff':'#55e5ff'}
        style={{'--reach':-(88+i*37%99)+'px'} as CSSProperties}/>
    </g>)}
  </g>;
}

export function PoseidonWave({direction,to,hits}:{direction:number;to:Point;hits:Point[]}) {
  // Draw along +X, then turn the entire surge into the displayed rank or file.
  const origin = [{x:0,y:to.y},{x:800,y:to.y},{x:to.x,y:800},{x:to.x,y:0}][direction];
  return <g className="poseidon-surge" stroke="none" transform={`translate(${origin.x} ${origin.y}) rotate(${[0,180,-90,90][direction]})`}
    style={{'--rise':POSEIDON_RISE_MS+'ms','--sweep':POSEIDON_WAVE_MS+'ms','--wall':POSEIDON_WALL_MS+'ms'} as CSSProperties}>
    <g className="poseidon-front">
      <g className="poseidon-water">
        <path fill="#06589e" opacity=".52" d="M-520 0 Q-280 -20 -99 -47 Q-21 -60 8 0 Q-21 60 -99 47 Q-280 20 -520 0"/>
        {[-1,1].map(side=><g key={side} transform={`scale(1 ${side})`}>
          <path fill="#039dd4" opacity=".78" d="M-376 23 C-200 33 -94 -5 -36 2 L4 -3 Q-2 48 -54 48 Q-92 38 -140 39Z"/>
          <path fill="#42e8ef" d="M-254 44 C-136 42 -87 13 -54 25 Q-25 28 -12 0 L6 0 Q0 38 -32 39 Q-55 38 -53 52 Q-110 32 -254 44"/>
          <path fill="#f3ffff" d="M-178 44 Q-105 36 -65 41 Q-80 22 -115 30 Q-80 11 -55 31 Q-39 44 -26 26 Q-18 17 -31 17 Q-39 18 -34 26 Q-47 20 -35 10 Q-22 2 -12 15 Q-6 12 -5 -3 L7 -3 Q7 22 -6 22 Q-9 40 -27 40 Q-36 56 -60 48 Q-98 38 -178 44"/>
          <g className="poseidon-current" fill="none" stroke="#caffff" strokeLinecap="round" strokeWidth="2.6">
            <path d="M-380 16 Q-245 28 -114 12 M-299 38 L-211 34 M-154 52 Q-99 41 -78 51 M-60 57 Q-22 64 -6 37"/>
          </g>
          {Array.from({length:12},(_,i)=><circle className="poseidon-froth" key={i} cx={14-i*12} cy={33+i*19%29} r={2+i%4}
            fill={i%2?'white':'#87faff'} style={{animationDelay:-i*67+'ms'}}/>)}
        </g>)}
        <g className="poseidon-trident" strokeLinejoin="round">
          <path fill="#f6bf55" stroke="#624722" strokeWidth="2.5" d="M-165 0 L-102 -5 Q-87 -26 -70 -26 L-49 -26 L-55 -32 L-27 -25 L-48 -15 L-45 -20 Q-78 -23 -85 -4 L-42 -4 L-48 -10 L-13 0 L-48 10 L-42 4 L-85 4 Q-78 23 -45 20 L-48 15 L-27 25 L-55 32 L-49 26 L-70 26 Q-87 26 -102 5Z"/>
          <path fill="#fff6b8" d="M-160 0 L-100 -3 L-42 -3 L-44 -7 L-18 0Z"/>
          <path fill="#0674a1" stroke="#ffed9f" strokeWidth="3" d="M-110 0 L-97 -8 L-84 0 L-97 8Z"/>
        </g>
      </g>
    </g>
    {hits.map(p=>{
      const x = direction<2 ? Math.abs(p.x-origin.x) : Math.abs(p.y-origin.y);
      return <Spray key={x} x={x}/>;
    })}
    <Spray x={800} wall/>
  </g>;
}
