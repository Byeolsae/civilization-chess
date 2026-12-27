import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { MEDIA_SETTINGS_KEY, parseMediaPreferences } from './civilizationMedia';
import { playMarsImpact } from './pieceSound';
import { MARS_HIT_MS } from './skillTiming';
import './marsStrike.css';

type Point = { x:number; y:number };

function Sword() {
  return <g stroke="#431d21" strokeWidth="2.4" strokeLinejoin="round">
    <g className="mars-tip">
      <path d="M-8 -4V-29L0 -45 8 -29V-6L2 -1 -2 -7Z" fill="#fff3cf"/>
      <path d="M0 -39L6 -28V-8L2 -4 0 -8Z" fill="#a9b5c5" stroke="none"/>
    </g>
    <g className="mars-hilt">
      <path d="M-8 -4L-2 -7 2 -1 8 -6V16H-8Z" fill="#e1e6eb"/>
      <path d="M0 0L6 -3V14H0Z" fill="#8597af" stroke="none"/>
      <path d="M-4 18H4V36H-4Z" fill="#b02a26"/>
      <path d="M-19 22L-16 13H16L19 22 7 19 0 24 -7 19Z M-6 34H6L4 41H-4Z" fill="#ffce61"/>
      <circle cy="17" r="4" fill="#d33922"/>
    </g>
  </g>;
}

export function DisarmedMark() {
  return <svg className="status-disarm" viewBox="0 0 100 100" aria-hidden="true">
    <g transform="translate(78 76)">
      <circle r="19" fill="#6a1420" stroke="#ffce78" strokeWidth="2"/>
      <g transform="rotate(39) scale(.35)"><Sword/></g>
    </g>
  </svg>;
}

export function MarsStrike({point,restore}:{point:Point;restore:boolean}) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(()=>{
    const frame = ref.current?.closest('.board-frame');
    if (!frame || restore) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const badge = frame.querySelector('.status-disarm');
    const reveal = reduced ? undefined : badge?.animate([{opacity:0},{opacity:1}],
      {delay:MARS_HIT_MS+425,duration:150,fill:'backwards'});
    const shake = reduced ? undefined : frame.animate([0,8,-5,3,-2,0].map(y=>({translate:'0 '+y+'px'})),
      {delay:MARS_HIT_MS,duration:210});
    const timer = setTimeout(()=>{
      try {
        if (!frame.closest('.live-demo-stage') && parseMediaPreferences(localStorage.getItem(MEDIA_SETTINGS_KEY)).moveSound)
          playMarsImpact();
      } catch { /* Settings storage may be unavailable. */ }
    },MARS_HIT_MS);
    return ()=>{clearTimeout(timer);shake?.cancel();reveal?.cancel();};
  },[restore]);

  // Aim from the open side of the board so the spear remains visible near corners.
  const angle = (point.x<400?1:-1)*(point.y<100?82:point.y<200?60:34);
  return <g ref={ref} transform={`translate(${point.x} ${point.y})`}
    className={restore?'mars-fx mars-restore':'mars-fx mars-strike'} style={{'--hit':MARS_HIT_MS+'ms'} as CSSProperties}>
    {!restore && <>
      <g className="mars-seal" fill="none" stroke="#b31d21">
        <circle r="45" strokeWidth="4"/><circle r="39" strokeWidth="2" strokeDasharray="4 4"/>
        {[0,90,180,270].map(a=><path key={a} transform={`rotate(${a})`} d="M-9 -46L0 -35 9 -46 0 -56Z" fill="#f3b34d" strokeWidth="3"/>)}
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`} fill="#b21d26" stroke="#ffcc72" strokeWidth="1.3">
          {Array.from({length:6},(_,i)=><path key={i} transform={`rotate(${i*18-37})`} d="M46 0Q59 -3 56 -17Q46 -12 46 0Z"/>)}
        </g>)}
      </g>
      <g transform={`rotate(${angle})`}>
        <g className="mars-spear" stroke="#481920" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M-3 -78L-8 -302 0 -351 8 -302 3 -78" fill="#ff9034" stroke="none" opacity=".65"/>
          <path d="M-5 -80V-273L0 -289 5 -273V-80Z" fill="#b11f23"/>
          <path d="M-2 -265V-97" stroke="#ffe081"/>
          <path d="M-7 -160L-44 -217 -21 -211 -20 -264 0 -238 0 -160Z" fill="#c4272b"/>
          <path d="M-10 -173L-33 -207 -15 -198 -16 -234" fill="none" stroke="#ffbb49"/>
          <path d="M-9 -161H9V-146H-9Z M-9 -124H9V-94H-9Z" fill="#f3b344"/>
          <path d="M0 7L-18 -62 -9 -79 -23 -96 -8 -90 0 -103 8 -90 23 -96 9 -79 18 -62Z" fill="#ffc34c"/>
          <path d="M0 1L-14 -61 0 -81Z" stroke="none" fill="#fff5c3"/>
          <path d="M0 1L14 -61 0 -81Z" stroke="none" fill="#a62b1d"/>
          <path d="M0 -88V-7" stroke="#fff1aa"/>
        </g>
      </g>
      <path className="mars-flash" fill="#fff6bb" stroke="#ff8d22" strokeWidth="3" d="M-78 -17L-24 -22 -23 -73 8 -30 67 -68 28 -8 75 13 21 24 33 67 -8 31 -62 60 -34 9Z"/>
    </>}
    {Array.from({length:14},(_,i)=><g key={i} transform={`rotate(${i*360/14})`}>
      <path className="mars-spark" style={{'--distance':-(54+i%4*13)+'px'} as CSSProperties} fill={i%2?'#ff8b27':'#ffdf79'} d="M0 -22L3 1 0 9 -3 1Z"/>
    </g>)}
    <g transform="rotate(36)"><g className="mars-blade"><Sword/></g></g>
  </g>;
}
