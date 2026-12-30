import type { AbilityGame } from './AbilityGame';
import type { AbilityPiece } from './abilityState';
import { translateUi } from './i18n';
import './cooldownBadge.css';

// Center the visible strokes on (0,0), independent of platform font metrics.
const digits: Record<number,string> = {
  1:'M-4 -5L0 -8V8M-4 8H4',
  2:'M-5 -4C-5 -9.333 5 -9.333 5 -4Q5 -1 1 2L-5 8H5',
  3:'M-5 -6Q-3 -8 0 -8C7 -8 6 0 0 0H-1H0C6.667 0 6.667 8 0 8Q-3 8 -5 6',
  4:'M3 8V-8H1L-6 3H6',
  5:'M5 -8H-4L-5 0Q-3 -2 0 -2C6.667 -2 6.667 8 0 8Q-3 8 -5 6',
  6:'M4 -7Q2 -8 0 -8Q-5 -8 -5 1V3A5 5 0 1 0 5 3A5 5 0 1 0 -5 3',
};

export function BoardCooldown({game,unit}:{game:AbilityGame;unit:AbilityPiece}) {
  const turns = unit.cooldownUntil - game.state.turns[unit.owner];
  if (turns <= 0) return null;
  const total = game.skillCooldown(unit.owner, game.loadouts[unit.owner].piece);
  return <span className="board-cooldown"><CooldownBadge turns={turns} total={total}/></span>;
}

export default function CooldownBadge({ turns, total }: { turns: number; total: number }) {
  if (turns <= 0) return null;
  const capacity = Math.max(total, turns);
  const step = 360 / capacity;
  const gap = capacity > 1 ? 10 : 0;
  const lit = capacity - turns;
  return <span className="cooldown-badge" role="img" aria-label={translateUi(`스킬 재사용까지 ${turns}턴`)} title={translateUi(`내 차례가 ${turns}번 돌아오면 재사용`)}>
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19.5" fill="#121923"/>
      {Array.from({ length: capacity }, (_, i) =>
        <circle key={i} className={i < lit ? 'cooldown-lit' : 'cooldown-track'}
          cx="20" cy="20" r="16.5" fill="none" strokeWidth="3.6" pathLength="360"
          strokeDasharray={`${step-gap} 360`} transform={`rotate(${-90+i*step+gap/2} 20 20)`}/>
      )}
      <path d="M17 1H23L20 6Z" fill="#ffe8aa"/>
      {digits[turns] ? <path key={turns} className="cooldown-number" transform="translate(20 20) scale(.9)"
        d={digits[turns]} fill="none" stroke="#fff6dd" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>
        : <text x="20" y="20" textAnchor="middle" dominantBaseline="central">{turns}</text>}
    </svg>
  </span>;
}
