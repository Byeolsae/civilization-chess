import { useEffect, useState, type CSSProperties } from 'react';
import { ChevronsDown, ChevronsUp } from 'lucide-react';
import { translateUi as t } from './i18n';
import { tiers, tierIndex } from './rank';
import RankEmblem from './RankEmblem';
import { finishAt, rankFrame, type RankResult } from './rankTransition';

export default function RankResultScene({result}:{result:RankResult}){
  const {points,change}=result;
  const [elapsed,setElapsed]=useState(0);
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let id=0;
    const start=performance.now();
    const tick=(now:number)=>{
      const time=motion.matches||!change?finishAt:Math.min(finishAt,now-start);
      setElapsed(time);
      if(time<finishAt)id=requestAnimationFrame(tick);
    };
    tick(start);
    return ()=>cancelAnimationFrame(id);
  },[change,points]);
  const {index,fill,display,direction,revealed,exiting}=rankFrame(result,elapsed);
  const tier=tiers[index];
  const Icon=direction==='up'?ChevronsUp:ChevronsDown;
  const event=direction==='up'?t('티어 승급'):direction==='down'?t('티어 강등'):'';
  const delta=(change>0?'+':change<0?'−':'')+Math.abs(change)+' RP';
  const label=[event,t(tiers[tierIndex(points)].name),points+' RP',delta].filter(Boolean).join(' · ');
  return <section className="result-rank" aria-label={label}
    data-direction={direction} data-revealed={revealed} data-exiting={exiting}
    style={{'--tier':tier.color,'--delta':change>0?'#84e3c2':change<0?'#ff998c':'#d0d7df'} as CSSProperties}>
    <div className="result-badge" aria-hidden="true">
      <RankEmblem key={index} index={index}/>
    </div>
    <div className="result-progress" aria-hidden="true">
      <div className="result-tier" key={index}>
        {t(tier.name)}
        {revealed&&<b><Icon/>{event}</b>}
      </div>
      <div className="result-track"><i style={{transform:'scaleX('+fill+')'}}/></div>
      <div className="result-points"><strong>{display} RP</strong><b>{delta}</b></div>
    </div>
  </section>;
}
