import { Eye, Pause, Radio } from 'lucide-react';
import type { Color } from 'chess.js';
import { civilizations, type Players } from './game';
import CivilizationIcon from './CivilizationIcon';
import { translateUi, useLocale } from './i18n';
import './spectator.css';

export default function SpectatorStatus({ players, rank, active, paused, reviewing, placing, check, duel }: {
  players: Players; rank: (side: Color) => string; active: Color; paused: boolean;
  reviewing: boolean; placing: boolean; check: boolean; duel: boolean;
}) {
  const ko = useLocale() === 'ko';
  const side = translateUi(active === 'w' ? '백' : '흑');
  const state = reviewing ? (ko ? '복기 중 · 대전 정지' : 'Review · Paused')
    : paused ? (ko ? '일시정지' : 'Paused')
    : placing ? (ko ? side+' 배치 중' : side+' setting up')
    : duel ? (ko ? '콜로세움 결투' : 'Colosseum duel')
    : side + (check ? (ko ? ' 체크' : ' in check') : (ko ? ' 계산 중' : ' thinking'));
  function team(color: Color) {
    const name = civilizations.find(c=>c.id===players[color])?.name;
    return <div className="spectator-team" data-active={!reviewing && active===color}>
      <CivilizationIcon color={color} civilization={players[color]} size={50}/>
      <div><strong>{translateUi(name)}</strong>
        <small>{translateUi(color==='w'?'백':'흑')} · {rank(color)}</small>
      </div>
    </div>;
  }
  return <section className="status-panel spectator-status" data-paused={paused}>
    <header>
      {reviewing ? <Eye/> : paused ? <Pause/> : <Radio/>}
      AI vs AI <span role="status">{state}</span>
    </header>
    <div className="spectator-pair">{team('w')}<b>VS</b>{team('b')}</div>
  </section>;
}
