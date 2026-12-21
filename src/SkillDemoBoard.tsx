import { translateUi } from './i18n';
import { useRef } from 'react';
import type { Square } from 'chess.js';
import type { Civilization } from './civilizations';
import { AbilityGame, type AbilityAction, type PassivePlacement } from './AbilityGame';
import Piece from './Piece';
import BoardTerrain from './BoardTerrain';
import SkillEffects from './SkillEffects';
import { PieceStatusEffects, Sandstorm } from './StatusEffects';
import { useMoveAnimation } from './useMoveAnimation';
import CooldownBadge from './CooldownBadge';
import DuelArena from './DuelArena';
import LawSelection from './LawSelection';

export type PracticeInput = {
  source: Square | null;
  targets: Set<Square>;
  choose: (square: Square) => void;
  perform: (action: AbilityAction) => void;
  place: (placement: PassivePlacement) => void;
};

export default function SkillDemoBoard({game,civilization,storm,step=0,practice}:{practice?:PracticeInput;game:AbilityGame;civilization:Civilization;storm:boolean;step?:number}) {
  const ref=useRef<HTMLDivElement>(null),skip=useRef<string|null>(null);
  const viewer=practice ? game.turn() : storm?'b':'w',flipped=storm && !practice;
  useMoveAnimation(ref,game,flipped,skip);
  const ranks=flipped?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1];
  const files=(flipped?'hgfedcba':'abcdefgh').split('');
  return <div className="board-section live-demo-stage">
    {game.state.duel ? <DuelArena game={game} players={{w:civilization,b:civilization}} enabled={!!practice} embedded onAction={practice?.perform ?? (()=>{})}/> : <div className="board-frame" data-board-theme={civilization}><div className="board" ref={ref} role={practice?"group":"img"} aria-label={translateUi(practice?"체스판":"실제 게임 엔진으로 재생하는 스킬 시연")}>
      {translateUi(ranks.flatMap((rank,row)=>files.map((file,column)=>{
        const square=`${file}${rank}` as Square,p=game.get(square),unit=game.unit(square);
        const fog=game.state.stormUntil[viewer]>0&&game.state.stormUntil[viewer]>=game.state.turns[viewer]&&(viewer==='w'?rank>=5:rank<=4);
        const cooldown=unit?Math.max(0,unit.cooldownUntil-game.state.turns[unit.owner]):0;
        const note=game.squareNote(square).split(' · ').filter(n=>!n.startsWith('영광 ')&&!n.startsWith('재사용 ')&&!n.startsWith('심판 ')&&!n.startsWith('탑승 ')&&!['행동불가','무장해제','매혹','추가 목숨','사막','피라미드','도로'].includes(n)).join(' · ');
        const Cell = practice ? 'button' : 'div';
        return <Cell key={square}
          onClick={practice ? () => practice.choose(square) : undefined}
          aria-label={practice ? square : undefined}
          data-selected={practice?.source===square || undefined}
          data-target={practice?.targets.has(square) || undefined} data-square={square} className={`square ${(file.charCodeAt(0)-97+rank)%2?'dark':'light'}`}>
          <BoardTerrain game={game} square={square} row={row} column={column} flipped={flipped}/>
          {translateUi(column===0&&<span className="rank-label">{translateUi(rank)}</span>)}{translateUi(row===7&&<span className="file-label">{translateUi(file)}</span>)}
          {translateUi(!fog&&p&&<Piece type={p.type} color={p.color} civilization={civilization} skill={game.loadouts[p.color].piece} lives={unit?.lives} revived={unit?.revived}/>)}
          {translateUi(!fog&&<PieceStatusEffects game={game} square={square}/>)}
          {translateUi(!fog&&cooldown>0&&<span className="board-cooldown"><CooldownBadge turns={cooldown}/></span>)}
          {translateUi(!fog&&note&&<span className="ability-marker">{translateUi(note)}</span>)}
        </Cell>;
      })))}
      <Sandstorm game={game} viewer={viewer} flipped={flipped}/><SkillEffects game={game} flipped={flipped} players={{w:civilization,b:civilization}}/>
    </div>
      {game.placementOwner() && game.loadouts.w.passive==='twelve-tables' && <div className="board-law-overlay"><LawSelection enabled onSelect={law=>practice?.place({law})} previewSelection={practice ? undefined : step>0?'military-code':null}/></div>}
    </div>}
    {translateUi(game.state.clocks&&<div className="demo-engine-info">{translateUi("백 ")}{translateUi(Math.floor(game.state.clocks.w/60000))}{translateUi("분 · 흑 ")}{translateUi(Math.floor(game.state.clocks.b/60000))}{translateUi("분")}</div>)}
    <div className="demo-graves" aria-label={translateUi("잡힌 기물")}><small>{translateUi("잡힌 기물")}</small>{translateUi((['w','b'] as const).flatMap(c=>game.graves(c).map(p=><span key={p.id} className={p.sealed?'sealed':''} title={translateUi(p.sealed?'부활 봉인':'사망한 기물')}><Piece type={p.type} color={p.owner} civilization={civilization} small skill={game.loadouts[p.owner].piece}/>{translateUi(p.sealed&&<b>{translateUi("봉인")}</b>)}</span>)))}</div>
  </div>;
}
