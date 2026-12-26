import { useEffect, useId, useState } from 'react';
import { ArrowDownToLine, Swords, Zap } from 'lucide-react';
import type { Skill } from './draft';
import SkillSymbol from './SkillSymbol';
import { translateUi, useLocale } from './i18n';
import './skillDial.css';

type DialProps = {
  card?: Skill; name: string; status: string; hint: string; label?: string;
  reference?: boolean; passive?: boolean; orbit?: boolean; piece?: boolean; deploy?: boolean; armed?: boolean; disabled: boolean; spent?: boolean;
  chargingSquare?: string; cooldown?: number; capacity?: number; uses?: number; onClick?: () => void;
};

export default function SkillDial({card,name,status,hint,label,reference,passive,orbit,piece,deploy,armed,disabled,spent,
  chargingSquare,cooldown=0,capacity=1,uses=0,onClick}: DialProps) {
  const Icon = deploy ? ArrowDownToLine : piece ? Swords : Zap;
  const circulating = orbit && card && !card.pending && !spent && !cooldown;
  const segments = Math.max(1, capacity);
  const filled = spent || !card ? 0 : Math.max(0, segments - cooldown - uses);
  const progress = cooldown>0 && chargingSquare ? chargingSquare+' · '+filled+'/'+segments : null;
  const gap = segments === 1 ? 0 : 6;
  const ko = useLocale() === 'ko';
  const tipId = useId();
  const [visible, setVisible] = useState(false);
  const category = passive ? (ko?'패시브':'Passive') : piece ? (ko?'기물 스킬':'Piece skill') : (ko?'액티브':'Active');
  useEffect(()=>{
    if (!visible) return;
    const dismiss = (e:KeyboardEvent)=>{ if(e.key==='Escape') setVisible(false); };
    document.addEventListener('keydown',dismiss);
    return ()=>document.removeEventListener('keydown',dismiss);
  },[visible]);
  return <div className="dial-anchor"
    onPointerEnter={e=>{if(e.pointerType==='mouse') setVisible(true);}}
    onPointerLeave={()=>setVisible(false)} onPointerDown={()=>setVisible(false)}
    onFocus={e=>{if(e.target.matches(':focus-visible')) setVisible(true);}}
    onBlur={()=>setVisible(false)}>
    <button type="button" className={['skill-dial',passive && 'passive-dial',deploy && 'deploy-dial',piece && 'piece-rail-button',armed && 'armed',spent && 'spent'].filter(Boolean).join(' ')}
    aria-label={label} aria-haspopup={passive || reference ? "dialog" : undefined} aria-pressed={armed} disabled={disabled} onClick={()=>{setVisible(false);onClick?.();}} aria-describedby={visible && card ? tipId : undefined}>
    <span className="dial-face">
      <svg className="dial-ring" data-filled={filled} viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="57" stroke={circulating ? "#657579" : "#bcae8c"} strokeWidth="2" />
        <circle cx="60" cy="60" r="46" stroke="#bcae8c" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="52" stroke="#080f15" strokeWidth="9" />
        {Array.from({length: segments}, (_, i) =>
          <circle key={i} cx="60" cy="60" r="52" pathLength="360" strokeWidth="6"
            stroke={i < filled ? 'currentColor' : cooldown ? '#37434d' : '#697882'}
            strokeDasharray={segments === 1 ? undefined : `${360 / segments - gap} 360`}
            transform={`rotate(${-90 + i * 360 / segments + gap / 2} 60 60)`}/>
        )}
      </svg>
      {circulating && <span className="dial-track" data-charges={segments > 1} aria-hidden="true">
        <span className="dial-orbit"/>
      </span>}
      <span className="dial-symbol">{card && !deploy ? <SkillSymbol skill={card}/> : <Icon/>}</span>
      {cooldown > 0 && <strong>{cooldown}</strong>}
    </span>
    {card && <b>{translateUi(name)}</b>}
    <small>{progress ?? translateUi(status)}</small>
    </button>
    {visible && card && <div role="tooltip" id={tipId} className="dial-tooltip">
      <div className="dial-tooltip-header">
        <span>{category}</span>
        <span>{translateUi(status)}{cooldown>0 && (ko?' · '+chargingSquare+' '+cooldown+'턴 남음':' · '+chargingSquare+' '+cooldown+' turns left')}</span>
      </div>
      <strong>{translateUi(card.name)}</strong>
      <p>{translateUi(card.description)}</p>
      {card.detail && card.detail!==card.description && <p>{translateUi(card.detail)}</p>}
      {!reference && hint && hint!==status && <div className="dial-tooltip-hint">{translateUi(hint)}</div>}
    </div>}
  </div>;
}
