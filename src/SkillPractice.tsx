import { useState } from 'react';
import { X, RotateCcw, Undo2 } from 'lucide-react';
import type { Square } from 'chess.js';
import { abilityNames, type AbilityAction, type PassivePlacement } from './AbilityGame';
import { SphinxChallenge } from './AbilityPanel';
import type { Skill } from './draft';
import { pieceNames, type Civilization } from './game';
import { translateUi as t, useLocale } from './i18n';
import { createSkillScenario } from './skillScenarios';
import SkillDemoBoard from './SkillDemoBoard';
import './skillPractice.css';

type Props = { skill: Skill; civilization: Civilization; onBack: () => void; onClose: () => void };

// Suggested openings only. All legal alternatives remain available.
const openings: Record<string, string> = {
  democracy: 'd6 → d4', philosophy: 'd6 → d4 · f3 → d4', olympics: 'd3 → d6 → e6',
  sparta: 'd6 → d4', mummy: 'd6 → d4', sphinx: 'd6 → d4', praetorian: 'd6 → d4',
  nile: 'd3 → e3', sandstorm: 'a1 → b1', pyramid: 'd4 · a1 → b1', roads: 'a4 · c2 → c4',
  legion: 'd4', vesta: 'd5', anubis: 'd6 · g6', zeus: 'd5', poseidon: 'a5 →',
};

export default function SkillPractice({ skill, civilization, onBack, onClose }: Props) {
  const ko = useLocale() === 'ko';
  const text = (kr: string, en: string) => ko ? kr : en;
  const [game, setGame] = useState(() => createSkillScenario(skill.id)!.game);
  const [revision, refresh] = useState(0);
  const [source, setSource] = useState<Square | null>(null);
  const [casting, setCasting] = useState('');
  const [axis, setAxis] = useState<'row' | 'column'>('row');
  const [direction, setDirection] = useState(0);
  const [quiz, setQuiz] = useState<AbilityAction | null>(null);
  const [variants, setVariants] = useState<AbilityAction[]>([]);
  const [error, setError] = useState(false);
  const placement = game.placementOwner();
  const over = !placement && game.isGameOver();
  const actions = over || placement ? [] : game.actions();
  const skills = [...new Set(actions.flatMap(a => a.kind === 'skill' && a.skill ? [a.skill] : []))];
  const pass = actions.find(a => a.kind === 'pass');
  const options = actions.filter(a => casting
    ? a.skill === casting && (a.direction === undefined || a.direction === direction)
    : a.kind === 'move' && a.from === source);
  const targets = new Set(options.map(a => a.to));
  const turn = placement ?? game.turn();
  const side = turn === 'w' ? text('백','White') : text('흑','Black');

  function clear() {
    setSource(null); setCasting(''); setQuiz(null); setVariants([]); setError(false);
    refresh(n => n + 1);
  }
  function perform(action: AbilityAction) {
    if (action.quiz === undefined && (action.kind === 'move' || action.skill === 'ballista') && game.needsQuiz(action.from, action.to)) {
      setQuiz(action);
      return;
    }
    try { game.perform(action); clear(); }
    catch { setQuiz(null); setError(true); }
  }
  function place(choice: PassivePlacement) {
    if (!placement) return;
    game.placePassive(placement, choice);
    clear();
  }
  function choose(square: Square) {
    if (over || quiz) return;
    if (placement) { if (skill.id !== 'twelve-tables') place({ square, axis }); return; }
    const matches = options.filter(a => a.to === square);
    if (matches.length === 1) { perform(matches[0]); return; }
    setVariants(matches);
    if (matches.length || casting) return;
    setSource(source !== square && game.get(square)?.color === turn ? square : null);
  }
  const prompt = over ? text('연습 종료 · 무르거나 다시 시작하세요.','Finished. Undo or restart to continue.')
    : placement ? skill.id === 'twelve-tables' ? text('법을 선택하고 확정하세요.','Choose and confirm a law.')
      : text('배치할 칸을 누르세요.','Choose a square for placement.')
    : game.state.duel ? text('결투장에서 이동할 칸을 누르세요.','Choose a destination in the arena.')
    : variants.length ? text('원하는 행동을 선택하세요.','Choose an action.')
    : casting === 'hades' ? text('아래 버튼으로 잡힌 적 기물 3개를 봉인하세요.','Seal the three captured enemies below.')
    : casting === 'anubis' ? text('룩과 나이트를 함께 지정합니다.','Mark the rook and knight together.')
    : casting || source ? text('표시된 칸을 누르세요.','Choose a highlighted square.')
    : skills.length ? text('아래 스킬을 누르거나 기물을 선택하세요.','Use a skill below or select a piece.')
    : text('기물을 선택하고 이동할 칸을 누르세요.','Select a piece and its destination.');

  return <aside className="skill-demo skill-practice" aria-label={text('스킬 연습','Skill practice')}>
    <header><div><small>{text('직접 해보기 · 양쪽 진영 조작','Practice · Play both sides')}</small><h3>{t(skill.name)}</h3></div>
      <button onClick={onClose} aria-label={t('닫기')}><X/></button>
    </header>
    <div className="demo-visual">
      <SkillDemoBoard game={game} civilization={civilization} storm={false} step={revision}
        practice={{source, targets, choose, perform, place}}/>
    </div>
    <div className="demo-explanation">
      <div className="practice-controls">
        <button onClick={onBack}>{text('시연으로','Back to demo')}</button>
        <button disabled={!game.state.ply || !!quiz} onClick={() => {game.undo();clear();}}><Undo2/>{text('무르기','Undo')}</button>
        <button onClick={() => {setGame(createSkillScenario(skill.id)!.game);setAxis('row');setDirection(0);clear();}}><RotateCcw/>{text('초기화','Reset')}</button>
      </div>
      <div className="demo-caption" role="status">
        <strong>{side} · {game.state.ply}{text('수',' moves')}</strong>
        <p>{prompt}</p>
        {!over && !game.state.ply && openings[skill.id] && <small>{text('추천','Try')}　{openings[skill.id]}</small>}
      </div>
      {placement && skill.id === 'roads' && <div className="practice-controls">
        <button aria-pressed={axis==='row'} onClick={()=>setAxis('row')}>{text('가로','Rows')}</button>
        <button aria-pressed={axis==='column'} onClick={()=>setAxis('column')}>{text('세로','Files')}</button>
      </div>}
      {!game.state.duel && <div className="practice-controls">
        {skills.map(id => <button key={id} aria-pressed={casting===id} onClick={()=>{
          setSource(null);setVariants([]);setCasting(casting===id?'':id);
        }}>{t(abilityNames[id] ?? id)}</button>)}
        {pass && <button onClick={()=>perform(pass)}>{t('행동 대기')}</button>}
        {casting==='poseidon' && ['→','←','↑','↓'].map((arrow,i)=><button key={arrow} aria-pressed={direction===i} onClick={()=>setDirection(i)}>{arrow}</button>)}
        {casting && options.length===1 && <button onClick={()=>perform(options[0])}>{text('스킬 사용','Use skill')}</button>}
        {variants.map(a=><button key={JSON.stringify(a)} onClick={()=>perform(a)}>{a.promotion ? t(pieceNames[a.promotion as keyof typeof pieceNames]) : a.id}</button>)}
      </div>}
      {error && <p role="alert">{text('이 행동을 실행할 수 없습니다. 다른 수를 선택하세요.','Action unavailable. Choose another move.')}</p>}
      <div className="demo-rules"><strong>{t('사용 방법과 효과')}</strong><p>{t(skill.description)}</p><p>{t(skill.detail)}</p></div>
    </div>
    <small className="demo-hint">{text('연습은 실제 대전에 반영되지 않습니다.','Practice does not affect your match.')}</small>
    {quiz && <SphinxChallenge onResolve={correct=>perform({...quiz,quiz:correct})}/>}
  </aside>;
}
