import { SkillGuide, GuidePieces } from './SkillGuide';
import { localize, translateUi, useLocale } from './i18n';
import CooldownBadge from './CooldownBadge';
import SkillDial, { PieceMeters } from './SkillDial';
import type { Square } from 'chess.js';
import { AbilityGame, abilityNames } from './AbilityGame';
import { pieceNames, type Players } from './game';
import { skills } from './draft';
import { pieceSkillInfo, pieceMeters } from './pieceSkills';

export function PieceSkillGuide({ game, square, players, mode, cargo, onCargo, onCancel }: {
  game: AbilityGame; square: Square; players: Players; mode: string; cargo: string;
  onCargo: (id: string) => void; onCancel:()=>void;
}) {
  const ko=useLocale()==='ko';
  const info = pieceSkillInfo(game, square), p = game.unit(square);
  if (!info || !p) return null;
  const card = skills[players[p.owner]].piece.find(s => s.id === info.skill);
  const t=(kr:string,en:string)=>ko?kr:localize(en);
  const instructions:Record<string,string>={
    minotaur:t('선택한 나이트를 다시 누르세요. 주변 8칸의 아군도 기절합니다.','Click the knight again. Adjacent allies will also be stunned.'),
    ballista:t('사격할 적을 선택하세요. 아군은 관통합니다.','Select the enemy to shoot. Shots pass through allies.'),
    geobukseon:t('돌진할 방향의 끝 칸을 누르세요. 첫 충돌은 아군도 위험합니다.','Choose an edge square. The first collision can kill an ally.'),
    gladiator:t('콜로세움에서 결투할 적을 선택하세요.','Choose an enemy for the Colosseum duel.'),
    cleopatra:t('매혹할 적 폰을 선택하세요.','Choose an enemy pawn to charm.'),
    trojan:t('목마에 태울 아군 폰을 선택하세요.','Choose a friendly pawn to board the horse.'),
    deploy:cargo?t('하차할 폰을 확인하고 금색 빈 칸을 선택하세요.','Check the passenger and select a gold empty square.'):t('하차할 폰을 선택하세요.','Choose a pawn to unload.'),
  };
  const hint=mode ? instructions[mode]??t('금색 대상 칸을 선택하세요.','Choose a gold square.')
    : !info.automatic && info.actions.length ? t('왼쪽 기물 스킬 버튼을 눌러 대상을 지정하세요.','Press the piece skill button on the left to start targeting.')
    : undefined;
  return <SkillGuide key={square} card={card} name={card?.name??abilityNames[info.skill]}
    label={[t('기물 스킬','Piece skill'),square,translateUi(pieceNames[p.type])].join(' · ')}
    status={<>
      {info.cooldown>0 && <CooldownBadge turns={info.cooldown} total={game.skillCooldown(p.owner,info.skill)}/>}
      {mode?t('대상 지정 중','Targeting'):translateUi(info.status)}
      {info.skill==='trojan' && <span>{t('탑승','Aboard')} {info.cargo.length}/4</span>}
    </>} hint={hint} onCancel={mode?onCancel:undefined}>
    {mode==='deploy' && <GuidePieces game={game} players={players} ids={info.cargo} selected={[cargo]} onPick={onCargo}/>}
    <p className="guide-timing">{translateUi(info.timing)}</p>
    {card?.detail && <details><summary>{translateUi('사용 조건과 효과')}</summary><p>{translateUi(card.detail)}</p></details>}
  </SkillGuide>;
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
