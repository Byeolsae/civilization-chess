import { useLocale } from './i18n';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { Chess, Color } from 'chess.js';
import { boardEvaluation, evaluationShare, evaluationLabel } from './boardEvaluation';
import type { LiveAnalysis } from './liveAnalysis';
import './evaluationBar.css';
import { civilizationAppearance } from './civilizations';
import type { Players } from './game';
import palettes from '../scripts/piece-palettes.json';
const piecePalettes: Record<string, Record<Color, { fill: string; line: string }>> = palettes;

export default function EvaluationBar({ game, revision, resigned, flipped, viewer, players, analysis, ply }: {
  game: Chess; revision: number; resigned: Color | null; flipped: boolean; viewer: Color; players: Players;
  analysis: LiveAnalysis; ply: number;
}) {
  const ko = useLocale()==='ko';
  const text = (kr:string,en:string) => ko ? kr : en;
  const {results,failed} = useSyncExternalStore(analysis.subscribe,analysis.snapshot);
  // A slow worker can be several moves behind. Never display an older position as current.
  const analyzed = ply && results.length===ply ? results[ply-1].white : undefined;
  const value = useMemo(()=>boardEvaluation(game,resigned,viewer,analyzed),[game,revision,resigned,viewer,analyzed]);
  const [open,setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if (!open) return;
    const outside = (e:PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e:KeyboardEvent) => { if (e.key==='Escape') setOpen(false); };
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);};
  },[open]);
  const white = (piecePalettes[civilizationAppearance[players.w]] ?? palettes.classic).w;
  const black = (piecePalettes[civilizationAppearance[players.b]] ?? palettes.classic).b;
  const share = value?.whiteShare ?? 50;
  const side = value?.leader==='w' ? text('백','White') : text('흑','Black');
  const magnitude = Math.round(Math.abs(value?.cp ?? 0)/10)*10;
  const title = !value ? text('평가 비공개','Evaluation hidden')
    : value.ended ? value.leader ? side+text(' 승리',' wins') : text('무승부','Draw')
    : magnitude>=90000 ? side+text(' 승리 수순',' winning line')
    : magnitude<25 ? text('대등','Even')
    : side+(magnitude<100 ? text(' 약간 우세',' slightly better') : magnitude<300 ? text(' 우세',' ahead') : text(' 크게 우세',' dominant'));
  const label = !value ? '—' : value.ended ? value.leader ? text('승','Win') : '½' : value.label;
  const scores = results.slice(Math.max(0,ply-20),ply).map(r=>r.white);
  const previous = results[ply-2]?.white;
  const delta = analyzed!==undefined && previous!==undefined && Math.max(Math.abs(previous),Math.abs(analyzed))<90000
    ? analyzed-previous : null;
  const source = value?.ended ? text('최종 결과','Final result') : analyzed!==undefined ? text('응수 분석 반영','Replies analyzed')
    : ply && !failed ? text('잠정 평가 · 분석 중','Estimate · Analyzing') : text('현재 배치 평가','Position estimate');
  const leader = !value?.ended && magnitude<25 ? '=' : value?.leader==='w' ? text('백','W') : value?.leader==='b' ? text('흑','B') : '=';
  const center = flipped ? share : 100-share;
  return <div ref={root} className="evaluation-wrap" style={{
    '--evaluation-white':white.fill,'--evaluation-black':black.fill,'--eval-center':center+'%'
  } as CSSProperties}>
    <button type="button" className={'evaluation-bar'+(flipped?' flipped':'')+(!value?' unavailable':'')}
      aria-label={text('우세 평가','Evaluation')+' · '+title+' '+label} aria-expanded={open} onClick={()=>setOpen(!open)}>
      <span className="eval-track">
      <span className="evaluation-white" style={{height:share+'%'}}/>
      {[-500,-300,-100,0,100,300,500].map(cp=><span key={cp} className={'eval-tick'+(!cp?' mid':'')} style={{top:evaluationShare(cp)+'%'}}/>)}
      </span>
      <span className="evaluation-label" data-side={value?.leader}>
        {value && <b>{leader}</b>}{label}
      </span>
    </button>
    {open && <div className="eval-details" role="status">
      <div><strong>{title}</strong><b>{label}</b></div>
      {!value ? <p>{text('배치·결투·시야 제한 중에는 평가를 숨깁니다.','Hidden during setup, duels or restricted vision.')}</p> : <>
        <small>{source}</small>
        {scores.length>=2 && <>
          <svg viewBox="0 0 240 64" aria-label={text('최근 우세 변화','Recent evaluation trend')} role="img">
            <path d="M0 32H240" stroke="#718195" strokeDasharray="3 4"/>
            <polyline points={scores.map((cp,i)=>i*234/(scores.length-1)+3+','+(64-.64*evaluationShare(cp))).join(' ')}
              fill="none" stroke="#f4d293" strokeWidth="2.5" strokeLinejoin="round"/>
          </svg>
          <div><small>{text('최근 분석 ','Last ')}{scores.length}{text('수',' moves')}</small>
            {delta!==null && <small>{text('직전 대비 ','Change ')}{evaluationLabel(delta)}</small>}</div>
        </>}
        <p>{text('+는 백 우세, −는 흑 우세예요. 1점은 폰 한 개 정도의 가치예요.','+ favors White, − favors Black. One point is about one pawn.')}</p>
      </>}
    </div>}
  </div>;
}
