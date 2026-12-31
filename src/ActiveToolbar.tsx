import { localize, translateUi, useLocale } from './i18n';
import { SkillGuide, GuidePieces } from './SkillGuide';
import { skills } from './draft';
import SkillDial from './SkillDial';
import type { Color } from 'chess.js';
import { AbilityGame, abilityNames } from './AbilityGame';
import type { ActiveTargeting } from './useActiveTargeting';
import { type Players } from './game';

import './activeTargeting.css';
export function ActiveButton({game,target,owner,onToggle,civilization}:{civilization:Players[Color];game:AbilityGame;target:ActiveTargeting;owner:Color;onToggle:()=>void}) {
  const card=skills[civilization].active.find(s=>s.id===target.skill);
  const used=game.state.activeUsed[owner];
  const name=card?.name??abilityNames[target.skill]??'액티브';
  return <aside className="active-rail" aria-label={translateUi("일회용 능력")}>
    <SkillDial card={card} name={name} armed={target.armed} spent={used}
      label={card?.pending ? [translateUi(name), translateUi('준비 중')].join(' ') : translateUi(name+' '+(used?'사용 완료':'사용'))}
      status={card?.pending?'준비 중':used?'사용 완료':target.skill==='pending'?'없음':target.armed?'취소':target.actions.length?'1회':'사용 불가'}
      disabled={!target.actions.length&&!target.armed} onClick={onToggle}
      hint={card?.pending?card.detail:used?'이미 사용한 능력입니다':target.actions.length?'선택 후 보드에서 대상을 지정하세요':'현재 사용할 수 있는 대상이 없습니다'}/>
  </aside>;
}
export function ActiveGuide({game,target,players,flipped}:{flipped:boolean;game:AbilityGame;target:ActiveTargeting;players:Players}) {
  const ko=useLocale()==='ko';
  if(!target.armed)return null;
  const t=(kr:string,en:string)=>ko?kr:localize(en);
  const {skill,graves,direction}=target;
  const card=skills[players[game.turn()]].active.find(item=>item.id===skill);
  const buried=skill==='hades'||skill==='osiris';
  const ids=buried?[...new Set(target.actions.flatMap(a=>a.id?.split(',')??[]))]:[];
  const hints:Record<string,string>={
    zeus:t('감전시킬 적을 선택하세요. 인접한 적에게 번개가 전이됩니다.','Choose an enemy. Lightning can chain to nearby enemies.'),
    poseidon:t('시작 칸에서 밀어낼 방향으로 드래그하세요. 가로는 행, 세로는 열입니다.','Drag from a square to push its row or column.'),
    anubis:t('적 기물 두 개를 고르세요. 킹은 제외되며, 지정된 기물은 각각 2킬을 달성하면 처형됩니다.','Choose two enemies except the king. Each is executed after two kills.'),
    hades:t('속박할 적 사망 기물 세 개를 고르세요. 세 번째 선택과 동시에 발동합니다.','Choose three captured enemies. The third selection binds them.'),
    osiris:graves.length?t('강조된 빈 칸을 눌러 부활시키세요.','Choose a highlighted empty square to revive the piece.'):t('부활시킬 아군 기물을 고르세요.','Choose a fallen ally to revive.'),
    vesta:t('성화를 받을 아군 기물을 선택하세요. 킹은 제외됩니다.','Choose a friendly piece other than the king to carry the flame.'),
    alesia:flipped?t('포위할 2×2 영역의 오른쪽 위 칸을 선택하세요.','Select the upper-right square of the 2×2 siege area.'):t('포위할 2×2 영역의 왼쪽 아래 칸을 선택하세요.','Select the lower-left square of the 2×2 siege area.'),
    pilum:t('무장 해제할 적 기물을 선택하세요.','Choose an enemy to disarm.'),
    set:t('모래 지대의 중심이 될 빈 칸을 선택하세요.','Select the empty center of the sand zone.'),
  };
  const total=skill==='anubis'?2:skill==='hades'?3:0;
  const current=total? [t('대상 선택','Targets'),graves.length+' / '+total,t('남은 대상 '+(total-graves.length)+'개',(total-graves.length)+' left')].join(' · ')
    :skill==='osiris'?graves.length?t('2 / 2 · 부활 위치','2 / 2 · Destination'):t('1 / 2 · 기물 선택','1 / 2 · Piece')
    :direction!==undefined?['→','←','↑','↓'][direction]+' '+t(['오른쪽','왼쪽','위쪽','아래쪽'][direction],['Right','Left','Up','Down'][direction])
    :t('대상 지정 중','Targeting');
  return <SkillGuide card={card} name={card?.name??abilityNames[skill]} label={t('액티브','Active skill')}
    onCancel={target.cancel} status={current} hint={hints[skill]??t('강조된 칸을 선택하세요.','Select a highlighted square.')}>
    {buried && <GuidePieces game={game} players={players} ids={ids} selected={graves} onPick={target.pickGrave}/>}
    {skill==='anubis' && graves.length>0 && <GuidePieces game={game} players={players} ids={graves} selected={graves}
      onPick={id=>{const square=game.state.pieces[id]?.square;if(square)target.select(square);}}/>}
  </SkillGuide>;
}
