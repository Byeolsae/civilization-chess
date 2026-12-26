import { ArrowDownToLine, Swords, Zap } from 'lucide-react';
import type { Skill } from './draft';
import SkillSymbol from './SkillSymbol';
import { translateUi } from './i18n';
import './skillDial.css';

type DialProps = {
  card?: Skill; name: string; status: string; hint: string; label?: string;
  passive?: boolean; orbit?: boolean; piece?: boolean; deploy?: boolean; armed?: boolean; disabled: boolean; spent?: boolean;
  cooldown?: number; capacity?: number; uses?: number; onClick?: () => void;
};

export default function SkillDial({card,name,status,hint,label,passive,orbit,piece,deploy,armed,disabled,spent,
  cooldown=0,capacity=1,uses=0,onClick}: DialProps) {
  const Icon = deploy ? ArrowDownToLine : piece ? Swords : Zap;
  const circulating = orbit && card && !card.pending && !spent && !cooldown;
  const segments = Math.max(1, capacity);
  const filled = spent || !card ? 0 : segments - cooldown - uses;
  const gap = segments === 1 ? 0 : 6;
  const title = [card && translateUi(card.description), translateUi(hint)].filter(Boolean).join('\n');
  return <button type="button" className={['skill-dial',passive && 'passive-dial',deploy && 'deploy-dial',piece && 'piece-rail-button',armed && 'armed',spent && 'spent'].filter(Boolean).join(' ')}
    aria-label={label} aria-haspopup={passive ? "dialog" : undefined} aria-pressed={armed} disabled={disabled} onClick={onClick} title={title}>
    <span className="dial-face">
      <svg className="dial-ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="57" stroke={circulating ? "#657579" : "#bcae8c"} strokeWidth="2" />
        <circle cx="60" cy="60" r="46" stroke="#bcae8c" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="52" stroke="#080f15" strokeWidth="9" />
        {Array.from({length: segments}, (_, i) =>
          <circle key={i} cx="60" cy="60" r="52" pathLength="360" strokeWidth="6"
            stroke={i < filled ? 'currentColor' : '#697882'}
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
    <small>{translateUi(status)}</small>
  </button>;
}
