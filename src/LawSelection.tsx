import { useEffect, useState } from 'react';
import { Check, LockKeyhole } from 'lucide-react';
import type { Color } from 'chess.js';
import { LawSymbol, numerals } from './TwelveTables';
import { romanLaws, type RomanLaw } from './romanLaws';
import { civilizationMedia } from './civilizationMedia';
import { localize, translateUi, useLocale } from './i18n';
import './lawSelection.css';

type Props = {
  enabled: boolean; onSelect: (law:RomanLaw)=>void; previewSelection?: RomanLaw|null;
  owner?: Color; hidden?: boolean; onHide?: ()=>void;
};

export default function LawSelection({enabled,onSelect,previewSelection,owner='w',hidden,onHide}:Props) {
  const ko = useLocale()==='ko';
  const [choice,setSelected] = useState<RomanLaw|null>(null);
  const preview = previewSelection!==undefined;
  const selected = preview ? previewSelection : choice;
  const [hover,setHover] = useState<RomanLaw|null>(null);
  const current = romanLaws.find(law=>law.id===selected);

  const detail = romanLaws.find(law=>law.id===hover) ?? current ?? romanLaws[0];

  useEffect(()=>{
    if (preview || !enabled || hidden) return;
    function shortcut(event:KeyboardEvent) {
      if (event.repeat || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        document.querySelector('dialog[open]') || (event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.closest('input,textarea,select')))) return;
      if (event.key==='Escape') onHide?.();
      const law = romanLaws[Number(event.key)-1];
      if (law) {
        setHover(null);
        setSelected(law.id);
        document.getElementById('law-'+law.id)?.focus({preventScroll:true});
      }
    }
    window.addEventListener('keydown',shortcut,true);
    return ()=>window.removeEventListener('keydown',shortcut,true);
  },[enabled,preview,hidden,onHide]);

  return <section id={preview?undefined:'law-selection'} className="law-selection" inert={preview}
    aria-label={translateUi('12표법 선택')}>
    <header>
      <img src={civilizationMedia.rome?.background ?? undefined} alt=""/>
      <small>{ko?(owner==='w'?'백':'흑'):(owner==='w'?'WHITE':'BLACK')} · {ko?'고대 로마':localize('ANCIENT ROME')}</small>
      <h2>{translateUi('12표법')}</h2>
      <p>{translateUi(enabled?'대전 시작 전, 적용할 법 하나를 선택하세요.':'상대가 법을 선택하고 있습니다.')}</p>
    </header>
    <div className="law-grid">
      {romanLaws.map((law,index)=><button type="button" key={law.id} id={preview?undefined:'law-'+law.id}
        disabled={!enabled} className="law-card" aria-pressed={selected===law.id} onClick={()=>{setHover(null);setSelected(law.id);}}
        onPointerEnter={event=>{if(event.pointerType==='mouse') setHover(law.id);}}
        onPointerLeave={()=>setHover(null)}
        onFocus={()=>setHover(law.id)} onBlur={()=>setHover(null)}
        aria-label={[law.name,law.effect,law.privilege].map(v=>translateUi(v)).join(' · ')}
        onKeyDown={event=>{
          if (event.key==='Enter' && selected===law.id) {
            event.preventDefault();
            if (!event.repeat) onSelect(law.id);
          }
        }}>
        <small>{numerals[index]}</small>
        <LawSymbol law={law.id}/>
        <strong>{translateUi(law.name)}</strong>
        {selected===law.id && <Check className="law-check"/>}
      </button>)}
      {numerals.slice(romanLaws.length).map(n=><button type="button" className="law-card law-locked" key={n} disabled>
        <small>{n}</small><LockKeyhole/><span>{translateUi('준비 중')}</span>
      </button>)}
    </div>
    <div className="law-actions">
      <div className="law-info" aria-live="polite">
        <strong>{translateUi(detail.name)}</strong>
        <span>{translateUi(detail.effect)}</span>
        <em>{translateUi(detail.privilege)}</em>
      </div>
      <button type="button" disabled={!enabled||!current} onClick={()=>current && onSelect(current.id)}>
        {current && <span><Check/>{translateUi(current.name)}</span>}{translateUi('법 선택 확정')}
      </button>
    </div>
  </section>;
}
