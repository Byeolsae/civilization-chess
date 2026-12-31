import { useEffect, useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, History } from 'lucide-react';
import { localize, translateUi, useLocale } from './i18n';
import './reviewTimeline.css';

export default function ReviewTimeline({ply,total,seek,exit,live}:{
  ply:number; total:number; seek:(ply:number)=>void; exit:()=>void; live:boolean;
}) {
  const ko=useLocale()==='ko';
  const timeline=useRef<HTMLElement>(null);
  const current=Math.min(ply,total);
  useEffect(()=>{
    function navigate(event:KeyboardEvent) {
      if(event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        !timeline.current?.getClientRects().length || document.querySelector('dialog[open],.match-options')) return;
      const target=event.target;
      if(target instanceof HTMLElement && (target.isContentEditable || target.matches('textarea,select,input:not([type=range])'))) return;
      if(event.key==='Escape') exit();
      else if(target instanceof HTMLInputElement) return; // Native range keys move one ply.
      else if(event.key==='ArrowLeft') seek(Math.max(0,current-1));
      else if(event.key==='ArrowRight') seek(Math.min(total,current+1));
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown',navigate);
    return ()=>window.removeEventListener('keydown',navigate);
  },[current,total,exit,seek]);

  const back=live?(ko?'실전 복귀':localize('Back to live')):(ko?'복기 종료':localize('Exit review'));
  return <nav className="review-timeline" ref={timeline} aria-label={translateUi('복기 이동')}>
    <History size={22}/><strong>{translateUi('복기 중')}</strong>
    <span>{current} / {total}</span>
    <button disabled={!current} onClick={()=>seek(current-1)} aria-label={translateUi('이전 수')}><ChevronLeft/></button>
    <input type="range" min={0} max={total} value={current} aria-label={ko?'복기할 수 선택':localize('Select a move to review')}
      onChange={event=>seek(event.currentTarget.valueAsNumber)}/>
    <button disabled={current===total} onClick={()=>seek(current+1)} aria-label={translateUi('다음 수')}><ChevronRight/></button>
    <button className="review-return" onClick={exit} aria-keyshortcuts="Escape" title={back+' (Esc)'}>
      {back}{current<total && live && <b>+{total-current}{ko?'수':localize(' plies')}</b>}<ArrowRight size={20}/>
    </button>
  </nav>;
}
