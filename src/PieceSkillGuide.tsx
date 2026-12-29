import { translateUi } from './i18n';
import CooldownBadge from './CooldownBadge';
import SkillDial, { PieceMeters } from './SkillDial';
import type { Square } from 'chess.js';
import { AbilityGame, abilityNames } from './AbilityGame';
import { pieceNames, type Players } from './game';
import { skills } from './draft';
import { pieceSkillInfo, pieceMeters } from './pieceSkills';

export function PieceSkillGuide({ game, square, players, mode, cargo, onCargo }: {
  game: AbilityGame; square: Square; players: Players; mode: string; cargo: string;
  onCargo: (id: string) => void;
}) {
  const info = pieceSkillInfo(game, square), p = game.unit(square);
  if (!info || !p) return null;
  const card = skills[players[p.owner]].piece.find(s => s.id === info.skill);
  return <section className="piece-skill-guide" aria-label={translateUi("선택한 기물 스킬")}>
    <div className="piece-skill-heading"><strong>{translateUi(square)} {translateUi(pieceNames[p.type])} · {translateUi(card?.name ?? abilityNames[info.skill])}</strong><span role="status">{translateUi(info.cooldown > 0 ? <CooldownBadge turns={info.cooldown} total={game.skillCooldown(p.owner,info.skill)}/> : info.status)}</span></div>
    <p>{translateUi(info.timing)}</p>
    {translateUi(info.skill === 'trojan' && <p>{translateUi("탑승 ")}{translateUi(info.cargo.length)}{translateUi("/4 · 주변 8칸")}</p>)}

    {translateUi(mode === 'deploy' && <div className="grave-choices">{translateUi(info.cargo.map(id => <button key={id} aria-pressed={cargo === id} onClick={() => onCargo(id)}>{translateUi("폰 · ")}{translateUi(id.slice(2))}{translateUi(" 출신")}</button>))}</div>)}
    <p className="piece-skill-hint">{translateUi(info.automatic ? '조건을 만족하면 자동으로 적용됩니다.' : mode ? mode === 'minotaur' ? '주변 강조 칸이 함께 영향을 받습니다. 선택한 나이트를 다시 누르면 발동합니다. 아군도 기절합니다.' : mode === 'deploy' && !cargo ? '하차시킬 폰을 먼저 고르세요.' : '금색으로 표시된 대상을 누르면 사용합니다. Esc로 취소합니다.' : '점은 일반 이동, 보라색 테두리는 스킬 대상입니다. 왼쪽 기물 스킬 버튼을 눌러 사용하세요.')}</p>
    <details><summary>{translateUi("사용 조건과 효과")}</summary><p>{translateUi(card?.detail)}</p></details>
  </section>;
}

export function PieceSkillButtons({ flipped, owner, civilization, game, square, mode, enabled, onSelect, onMode }: {
  flipped: boolean; owner: keyof Players; civilization: Players[keyof Players]; game: AbilityGame; square: Square | null; mode: string; enabled: boolean; onSelect: (square:Square)=>void; onMode: (mode: string) => void;
}) {
  const info = square ? pieceSkillInfo(game, square) : null;
  const skill = info?.skill ?? game.loadouts[owner].piece;
  const card = skills[civilization].piece.find(s => s.id === skill);
  const turns = game.skillCooldown(owner, skill);
  const meters = pieceMeters(game,owner,flipped);
  const charging = !info && meters[0]?.remaining ? meters[0] : undefined;
  const cooldown = info?.cooldown ?? charging?.remaining ?? 0;
  const capacity = skill === 'gladiator' ? 2 : turns;
  const uses = skill === 'gladiator' && info && square ? game.unit(square)?.duelUses ?? 0 : 0;
  const spent = capacity > 0 && uses >= capacity;
  const modes = info && skill === 'trojan' ? ['trojan', 'deploy'] : [skill];
  return <div className="piece-skill-rail" aria-label={translateUi("기물 스킬 버튼")}>
    <span className="skill-rail-label">{translateUi("기물 스킬")}</span>
    {meters.length>1 && card ? <PieceMeters meters={meters} card={card} selected={square} enabled={enabled}
      armed={mode===skill} onSelect={onSelect} onToggle={()=>onMode(mode===skill?'':skill)}/> : modes.map(id => {
      const armed = mode === id;
      const available = info?.actions.some(a => a.skill === id);
      return <SkillDial key={id} piece orbit={turns===0} deploy={id==='deploy'} card={card}
        name={abilityNames[id] ?? card?.name ?? '기물 선택'} armed={armed} spent={spent}
        disabled={!enabled || !info || info.automatic || (!available && !armed)}
        cooldown={cooldown} chargingSquare={charging?.square ?? square ?? undefined} capacity={capacity} uses={uses}
        status={!card ? '없음' : charging ? '대기 중' : !info ? '기물 선택' : spent ? '사용 완료' : info.cooldown ? '대기 중' : info.automatic ? '자동 적용' : armed ? '선택 중 · 취소' : available ? '사용하기' : '사용 불가'}
        hint={!card ? '없음' : info?.status ?? '보드에서 스킬을 가진 아군 기물을 선택하세요'}
        onClick={() => onMode(armed ? '' : id)}/>;
    })}
  </div>;
}
