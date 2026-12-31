import { moveLabel } from './turnNotation';
import { translateUi, useLocale } from './i18n';
import { useEffect, type ReactNode, type RefObject } from 'react';
import type { RecordedMove } from './AbilityGame';
import { ArrowRight, ChartNoAxesCombined, Flag, RotateCcw, History, Pause, Play, ChevronRight, Swords, Sparkles, ChevronLeft, ChevronsLeft, ChevronsRight, RotateCw } from 'lucide-react';
import Piece from './Piece';
import { pieceNames, type Players } from './game';
import { skills } from './draft';
import SkillSymbol from './SkillSymbol';
import './matchHistory.css';

const skillAliases: Record<string, string> = { deploy: 'trojan', 'vesta-heir': 'vesta' };

function HistoryEntry({ move, players, index, current, onReview, startsTurn }: {
  move: RecordedMove; players: Players; index: number;
  current: number; onReview: (ply: number) => void; startsTurn: boolean;
}) {
  const ko = useLocale() === 'ko';
  const {color, historySkill, promotion} = move;
  const civ = players[color];
  const options = skills[civ];
  const id = historySkill && (skillAliases[historySkill] ?? historySkill);
  const skill = id && [...options.active, ...options.piece].find(item => item.id === id);
  const captured = move.captured ?? (move.flags.includes('e') ? 'p' : undefined);
  const victim = move.capturedColor ?? (color === 'w' ? 'b' : 'w');
  const side = translateUi(color === 'w' ? '백' : '흑');
  const latest = current === index + 1;
  const captureText = captured ? translateUi(pieceNames[captured]) + (ko ? ' 포획' : ' captured') : '';
  // Preserve custom notations such as chained lightning and bonus actions.
  const plainMove = !move.flags.includes('s') && /^[PNBRQK][a-h][1-8][–×][a-h][1-8](=[QRBN])?$/.test(move.san);
  const label = [moveLabel(move), side, translateUi(move.san), captureText, translateUi('복기')].filter(Boolean).join(' ');
  return <button className={['match-history-entry', startsTurn && 'turn-start', latest && 'is-latest'].filter(Boolean).join(' ')}
    onClick={() => onReview(index + 1)} aria-label={label} aria-current={latest ? 'step' : undefined}>
    <span className="history-index">{moveLabel(move)}</span>
    <span className="history-side"><i className={color}/>{side}</span>
    <span className={historySkill ? 'history-action-icon skill-mark' : 'history-action-icon'} aria-hidden="true">
      {skill ? <SkillSymbol skill={skill} civilization={civ} color={color}/> : move.flags.includes('s') ? <Sparkles size={20}/> :
        <Piece type={move.piece} color={color} civilization={civ} small/>}
    </span>
    <span className="history-notation" title={translateUi(move.san)}>
      {plainMove ? <span className="history-path">
        <span>{move.from}</span>
        {captured ? <b>×</b> : <ArrowRight size={22} strokeWidth={1.5}/>}
        <strong>{move.to}</strong>
      </span> : translateUi(move.san)}
    </span>
    <span className="history-result">
      {captured && <span className="history-capture" title={captureText}>×<Piece type={captured} color={victim} civilization={players[victim]} small/></span>}
      {promotion && <span>↑<Piece type={promotion} color={color} civilization={civ} small/></span>}
      {historySkill && !captured && (ko ? '스킬' : 'Skill')}
    </span>
    <ChevronRight className="history-row-arrow" size={16}/>
  </button>;
}

export default function MatchHistory({ completedTurns, panelRef, moves, players, listRef, onReview, waiting, reviewPly, onLive, onFlip, live, drawControl, onAction, onAnalyze, spectator, practiceControls }: {
  completedTurns: number; panelRef: (element:HTMLElement|null)=>void; moves: RecordedMove[]; players: Players; listRef: RefObject<HTMLDivElement | null>;
  onReview: (ply: number) => void; waiting: string; reviewPly:number|null; onLive:()=>void; onFlip:()=>void; live:boolean; onAnalyze?: () => void; spectator?: {paused:boolean;toggle:()=>void}; drawControl?: ReactNode; practiceControls?: ReactNode; onAction: (action: 'new' | 'resign') => void;
}) {
  const ko = useLocale() === 'ko';
  const turns = moves.map(move => move.before.split(' ')[5]);
  const playLabel = spectator?.paused ? (reviewPly !== null ? (ko?'현재 대전으로 돌아가 재생':'Resume live match') : (ko?'계속하기':'Resume')) : (ko?'일시정지':'Pause');
  const current=reviewPly===null?moves.length:Math.min(reviewPly,moves.length);
  useEffect(()=>{
    const list = listRef.current;
    if (!list) return;
    if (reviewPly === null) {
      list.scrollTop = list.scrollHeight;
      return;
    }
    const row = list.querySelector<HTMLElement>('[aria-current="step"]');
    if (!row) list.scrollTop = 0;
    else if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }, [reviewPly, listRef]);
  return <section ref={panelRef} className="match-history" data-spectator={!!spectator} aria-label={translateUi("대전 기록")}>
    <header className="match-history-heading"><div><History size={17}/><h3>{translateUi("대전 기록")}</h3><span>{completedTurns}{ko?'턴 · ':completedTurns===1?' turn · ':' turns · '}{moves.length}{ko?'수':moves.length===1?' ply':' plies'}</span></div>
      <button className="history-review-action" disabled={!moves.length&&reviewPly===null} onClick={()=>reviewPly===null?onReview(moves.length):onLive()}><Play size={12} fill="currentColor"/>{translateUi(reviewPly===null?"복기":"현재 대전으로 돌아가기")}</button>
    </header>
    {!spectator&&reviewPly!==null&&<div className="inline-review-status" role="status"><strong>{translateUi('복기 중')} · {current} / {moves.length}</strong>{live&&<small>{translateUi('복기 중에도 실제 대전과 제한 시간은 계속 진행됩니다.')}</small>}</div>}
    <div className="match-history-columns" aria-hidden="true"><span>{ko?'턴':'Turn'}</span><span>{translateUi("진영")}</span><span>{translateUi("행동")}</span></div>
    <div className="match-history-list" ref={listRef} aria-label={translateUi("수를 누르면 해당 장면 복기")}>
      {translateUi(!moves.length ? <div className="match-history-empty"><Swords size={27} strokeWidth={1.25}/><strong>{translateUi("첫 수를 기다리고 있어요")}</strong><p>{translateUi(waiting)}</p></div> : moves.map((move, index) =>
        <HistoryEntry key={index} move={move} index={index} current={current} players={players} onReview={onReview}
          startsTurn={index > 0 && turns[index - 1] !== turns[index]}/>
      ))}
    </div>
    {spectator && <label className="spectator-seek">
      <span>{ko?'기보 탐색':'Timeline'}</span>
      <input type="range" min={0} max={moves.length} value={current} disabled={!moves.length}
        aria-label={ko?'복기할 수 선택':'Select a move to review'}
        onChange={event=>onReview(event.currentTarget.valueAsNumber)}/>
      <span>{current} / {moves.length}</span>
    </label>}
    <nav className="history-navigation" aria-label={translateUi('복기 이동')}>
      <button disabled={current===0} onClick={()=>onReview(0)} aria-label={translateUi('처음으로')} title={translateUi('처음으로')}><ChevronsLeft size={20}/></button>
      <button disabled={current===0} onClick={()=>onReview(current-1)} aria-label={translateUi('이전 수')} title={translateUi('이전 수')}><ChevronLeft size={21}/></button>
      {spectator && live ? <button className="spectator-toggle" onClick={spectator.toggle} aria-label={playLabel} title={playLabel}>
        {spectator.paused ? <Play fill="currentColor"/> : <Pause fill="currentColor"/>}
      </button> : <button onClick={onFlip} aria-label={translateUi('보드 뒤집기')} title={translateUi('보드 뒤집기')}><RotateCw size={17}/></button>}
      <button disabled={current===moves.length} onClick={()=>onReview(current+1)} aria-label={translateUi('다음 수')} title={translateUi('다음 수')}><ChevronRight size={21}/></button>
      <button disabled={reviewPly===null} onClick={onLive} aria-label={translateUi('현재 대전으로 돌아가기')} title={translateUi('현재 대전으로 돌아가기')}><ChevronsRight size={20}/></button>
    </nav>
    <div className="history-match-actions">
      {practiceControls ?? <>
      <button aria-haspopup="dialog" onClick={() => onAction('new')}><RotateCcw size={20}/>{translateUi('새 대전')}</button>
      {drawControl}
      {onAnalyze ? <button aria-haspopup="dialog" onClick={onAnalyze}><ChartNoAxesCombined size={20}/>{ko?'분석하기':'Analyze game'}</button> : spectator ?
        <button onClick={onFlip}><RotateCw size={20}/>{translateUi('보드 뒤집기')}</button> : <button aria-haspopup="dialog" disabled={!live} onClick={() => onAction('resign')}><Flag size={20}/>{translateUi('기권')}</button>}
      </>}
    </div>
  </section>;
}
