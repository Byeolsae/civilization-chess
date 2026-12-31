import type { Square } from 'chess.js';
import type { pieceMeters } from './pieceSkills';
import { useEffect, useId, useState } from 'react';
import { ArrowDownToLine, Swords, Zap } from 'lucide-react';
import type { Skill } from './draft';
import SkillSymbol from './SkillSymbol';
import { formatMessage, localize, translateUi, useLocale } from './i18n';
import './skillDial.css';

type DialProps = {
  card?: Skill; name: string; status: string; hint: string; label?: string;
  reference?: boolean; passive?: boolean; orbit?: boolean; piece?: boolean; deploy?: boolean; armed?: boolean; disabled: boolean; spent?: boolean;
  compact?: boolean; selected?: boolean; chargingSquare?: string; cooldown?: number; capacity?: number; uses?: number; onClick?: () => void;
};

export default function SkillDial({card,name,status,hint,label,reference,passive,orbit,piece,deploy,armed,disabled,spent,
  compact,selected,chargingSquare,cooldown=0,capacity=1,uses=0,onClick}: DialProps) {
  const Icon = deploy ? ArrowDownToLine : piece ? Swords : Zap;
  const circulating = orbit && card && !card.pending && !spent && !cooldown;
  const segments = Math.max(1, capacity);
  const filled = spent || !card || card.pending ? 0 : Math.max(0, segments - cooldown - uses);
  const progress = (compact || cooldown>0) && chargingSquare ? chargingSquare+' · '+filled+'/'+segments : null;
  const gap = segments === 1 ? 0 : 6;
  const ko = useLocale() === 'ko';
  const tipId = useId();
  const [visible, setVisible] = useState(false);
  const category = passive ? (ko?'패시브':localize('Passive')) : piece ? (ko?'기물 스킬':localize('Piece skill')) : (ko?'액티브':localize('Active'));
  useEffect(()=>{
    if (!visible) return;
    const dismiss = (e:KeyboardEvent)=>{ if(e.key==='Escape') setVisible(false); };
    document.addEventListener('keydown',dismiss);
    return ()=>document.removeEventListener('keydown',dismiss);
  },[visible]);
  return <div className="dial-anchor" data-square-id={compact ? chargingSquare : undefined} data-selected={selected || undefined}
    onPointerEnter={e=>{if(e.pointerType==='mouse') setVisible(true);}}
    onPointerLeave={()=>setVisible(false)} onPointerDown={()=>setVisible(false)}
    onFocus={e=>{if(e.target.matches(':focus-visible')) setVisible(true);}}
    onBlur={()=>setVisible(false)}>
    <button type="button" className={['skill-dial',passive && 'passive-dial',deploy && 'deploy-dial',piece && 'piece-rail-button',armed && 'armed',spent && 'spent'].filter(Boolean).join(' ')}
    aria-label={label} aria-haspopup={reference ? "dialog" : undefined} aria-pressed={armed} disabled={disabled} onClick={()=>{setVisible(false);onClick?.();}} aria-describedby={visible && card ? tipId : undefined}>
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
    {card && !compact && <b>{translateUi(name)}</b>}
    <small>{progress ?? translateUi(status)}</small>
    {compact && <span className="meter-status">{translateUi(status)}</span>}
    </button>
    {visible && card && <div role="tooltip" id={tipId} className="dial-tooltip">
      <div className="dial-tooltip-header">
        <span>{category}</span>
        <span>{translateUi(status)}{cooldown>0 && <> · {chargingSquare} {cooldown === 1 ? translateUi('1턴 남음') : formatMessage('{0}턴 남음', [cooldown])}</>}</span>
      </div>
      <strong>{translateUi(card.name)}</strong>
      <p>{translateUi(card.description)}</p>
      {card.detail && card.detail!==card.description && <p>{translateUi(card.detail)}</p>}
      {!reference && hint && hint!==status && <div className="dial-tooltip-hint">{translateUi(hint)}</div>}
    </div>}
  </div>;
}

export function PieceMeters({meters,card,selected,armed,enabled,onSelect,onToggle,onInspect,inactive}: {
  meters:ReturnType<typeof pieceMeters>; card:Skill; selected?:Square|null; armed?:boolean;
  enabled?:boolean; onSelect?:(square:Square)=>void; onToggle?:()=>void; onInspect?:()=>void; inactive?:string|null;
}) {
  const ko=useLocale()==='ko';
  return <div className="piece-meters" data-many={meters.length>2}>
    <strong>{translateUi(card.name)}</strong>
    {meters.map(m=>{
      const current=m.square===selected;
      const targeting=current && armed;
      const status=inactive ?? (m.remaining ? (ko?'충전 중':localize('Charging')) : targeting ? (ko?'취소':localize('Cancel'))
        : !enabled && !onInspect ? (ko?'대기':localize('Waiting')) : !m.ready ? (ko?'조건 미충족':localize('Not ready'))
        : current ? (ko?'사용하기':localize('Use')) : (ko?'준비 완료':localize('Ready')));
      return <SkillDial key={m.id} piece compact selected={current} card={card} name={card.name}
        label={[m.square,translateUi(card.name),status,m.capacity-m.remaining+'/'+m.capacity].join(' · ')}
        chargingSquare={m.square} cooldown={m.remaining} capacity={m.capacity}
        status={status} reference={!!onInspect} armed={onInspect ? undefined : !!targeting}
        disabled={!onInspect && (!enabled || (current && !m.ready && !targeting))}
        hint={current ? (ko?'보드에서 대상을 선택하세요':localize('Choose a target on the board')) : (ko?'눌러서 기물 선택':localize('Select this piece'))}
        onClick={()=>onInspect ? onInspect() : current ? onToggle?.() : onSelect?.(m.square)}/>;
    })}
  </div>;
}
