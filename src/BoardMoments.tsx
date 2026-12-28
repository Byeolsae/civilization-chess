import { useId, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { boardPoint } from './skillEffectEvents';
import type { Moment } from './boardMomentEvents';
import './boardMoments.css';

function Shatter({src,king}:{src:string;king:boolean}){
  const id=useId();
  const rim=[[-44,-44],[5,-44],[44,-44],[44,6],[44,44],[-7,44],[-44,44],[-44,-4]];
  return <g className={king?'fallen-king':'fallen-unit'}>
    {rim.map(([x,y],i)=>{
      const [u,v]=rim[(i+1)%rim.length];
      const clip=id+'-'+i;
      return <g key={clip}>
        <clipPath id={clip}><path d={`M0 0L${x} ${y}L${u} ${v}Z`}/></clipPath>
        <g className="fallen-chip" style={{'--scatter-x':(x+u)*.43+'px','--scatter-y':(y+v)*.43+'px','--spin':(i%2?34:-32)+'deg'} as CSSProperties}>
          <image clipPath={`url(#${clip})`} href={src} x="-44" y="-44" width="88" height="88"/>
        </g>
      </g>;
    })}
    {king&&<g transform="translate(0 -14)">
      <g className="fallen-crown">
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
          <path className="crown-half" d="M0 -20L13 0 24 -13 18 17H0L-3 5 3 -3Z" fill="#ffda71" stroke="#764524" strokeWidth="2"/>
        </g>)}
      </g>
    </g>}
  </g>;
}

export function BoardMoment({event,flipped,src}:{event:Moment;flipped:boolean;src?:string}){
  const glowId=useId();
  const ref=useRef<SVGGElement>(null);
  useLayoutEffect(()=>{
    if(event.kind!=='promotion'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const piece=ref.current?.closest('.board')?.querySelector(`[data-square="${event.at}"] .piece`);
    const reveal=piece?.animate([{opacity:0,filter:'brightness(3)'},{opacity:1,filter:'brightness(1)'}],
      {duration:255,delay:345,fill:'backwards',easing:'ease-out'});
    return ()=>reveal?.cancel();
  },[event]);
  const {x,y}=boardPoint(event.at,flipped);
  const origin=event.kind==='promotion'?boardPoint(event.from,flipped):null;
  return <g ref={ref} className="board-moment" transform={`translate(${x} ${y})`}>
    {event.kind==='capture'&&src&&<Shatter src={src} king={event.piece.type==='k'}/>}
    {origin&&<>
      <image className="ascending-pawn" style={{'--px':origin.x-x+'px','--py':origin.y-y+'px'} as CSSProperties} href={src} x="-43" y="-43" width="86" height="86"/>
      <defs>
        <radialGradient id={glowId}>
          <stop stopColor="#ffffed"/><stop offset=".48" stopColor="#ffdc72" stopOpacity=".78"/>
          <stop offset="1" stopColor="#ffc049" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <circle className="promotion-bloom" r="52" fill={`url(#${glowId})`}/>
      {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
        <path className="promotion-arc" d="M0 39A39 39 0 0 0 0 -39" pathLength="1" stroke="#ffe294" strokeWidth="3" fill="none"/>
      </g>)}
      {[-2,-1,0,1,2].map(i=><path key={i} className="promotion-light" d={`M${i*15} 35v-68`} stroke="#fff4b1" strokeWidth="4" strokeLinecap="round" style={{animationDelay:285+Math.abs(i)*38+'ms'}}/>)}
    </>}
    {(event.kind==='shock'||event.kind==='stun')&&<g transform={event.kind==='shock'?'translate(0 0)':'translate(0 -24)'}>
      {[0,1,2,3,4].map(i=><g key={i} transform={`rotate(${i*72})`}>
        <path className="status-clear" d={event.kind==='shock'?'M5 -15L-6 0H0L-3 12 9 -4H2Z':'M0 -9L3 -3 10 0 3 3 0 9 -3 3 -10 0 -3 -3Z'}
          fill={event.kind==='shock'?'#86eaff':'#ffe587'} stroke="#443355" strokeWidth="1.5"/>
      </g>)}
    </g>}
  </g>;
}
