import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCw, X } from 'lucide-react';
import type { Chess } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import type { Players } from './game';
import { translateUi as t, useLocale } from './i18n';
import MatchReview from './MatchReview';
import type { AnalysisRequest, Assessment, Grade } from './moveAnalysis';
import './gameAnalysis.css';

const grades = {
  brilliant: ['!!','탁월한 수','Brilliant','#50e2d4'],
  best: ['★','최선의 수','Best','#a4db82'],
  good: ['✓','좋은 수','Good','#94c4ff'],
  inaccuracy: ['?!','부정확한 수','Inaccuracy','#ffda7f'],
  mistake: ['?','실수','Mistake','#ff9b5b'],
  blunder: ['??','치명적 실수','Blunder','#ff737a'],
  forced: ['→','유일한 수','Forced','#bcc3d4'],
} as const;
const gradeKeys = Object.keys(grades) as Grade[];

export default function GameAnalysis({game,players,flipped,onClose}: {
  game: Chess; players: Players; flipped: boolean; onClose: () => void;
}) {
  const ko = useLocale() === 'ko';
  const text = (kr:string,en:string) => ko ? kr : en;
  const dialog = useRef<HTMLDialogElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const moves = useMemo(()=>game.history({verbose:true}),[game]);
  const [results,setResults] = useState<Assessment[]>([]);
  const [failed,setFailed] = useState(false);
  const [index,setIndex] = useState(0);
  const [reverse,setReverse] = useState(flipped);
  const [preview,setPreview] = useState(false);
  const current = results[index];
  const grade = current && grades[current.grade];
  const done = results.length === moves.length;
  const jump = (i:number) => {
    setIndex(Math.max(0, Math.min(moves.length-1, i)));
    setPreview(false);
  };

  useEffect(()=>{
    const element = dialog.current!;
    element.showModal();
    return ()=>element.close();
  },[]);
  useEffect(()=>{
    const worker = new Worker(new URL('./analysis.worker.ts',import.meta.url),{type:'module'});
    worker.onmessage = ({data}:MessageEvent<Assessment | {error:true}>) => {
      if ('error' in data) setFailed(true);
      else setResults(previous=>[...previous,data]);
    };
    worker.onerror = () => setFailed(true);
    const request: AnalysisRequest = game instanceof AbilityGame ? {variant:game.save()}
      : {initial:moves[0].before,moves:moves.map(move=>move.san)};
    worker.postMessage(request);
    return ()=>worker.terminate();
  },[game,moves]);
  useEffect(()=>{
    const list = rows.current;
    const row = list?.children[index] as HTMLButtonElement | undefined;
    if (row && list?.contains(document.activeElement)) row.focus({preventScroll:true});
    row?.scrollIntoView({block:'nearest'});
  },[index]);

  const counts = useMemo(()=>{
    const totals = {w: {} as Partial<Record<Grade,number>>, b: {} as Partial<Record<Grade,number>>};
    results.forEach(({grade},i)=>{
      const side = totals[moves[i].color];
      side[grade] = (side[grade] ?? 0)+1;
    });
    return totals;
  },[moves,results]);
  const side = (i:number)=>moves[i].color==='w'?text('백','White'):text('흑','Black');
  const label = (key:Grade)=>grades[key][ko?1:2];
  const x = (i:number)=>1000*(i+1)/moves.length;
  const points = results.map((r,i)=>x(i)+','+(100-92*Math.tanh(r.white/500))).join(' ');
  const reason = current && (current.grade==='forced' ? text('가능한 행동이 하나뿐이었어요.','There was only one legal action.')
    : current.mate && current.loss===0 ? text('승리를 확정한 수예요.','This move secured the win.')
    : current.grade==='brilliant' ? current.gap>50000
      ? text('검토한 후보 중 유일하게 승리로 이어지는 수예요.','Only this line led to a win in the search.')
      : text(`다음 후보보다 약 ${(current.gap/100).toFixed(2)}점 앞선 수예요.`,`About ${(current.gap/100).toFixed(2)} points ahead of the next candidate.`)
    : current.loss===0 ? text('검토한 후보 중 가장 높은 평가를 받았어요.','This was a top choice among the moves examined.')
    : current.loss>50000 ? text('추천 수와 비교하면 승패가 달라질 수 있어요.','The alternative changes the projected outcome.')
    : text(`추천 수보다 약 ${(current.loss/100).toFixed(2)}점 낮아요.`,`About ${(current.loss/100).toFixed(2)} points below the suggestion.`));

  return <dialog ref={dialog} className="game-analysis" aria-labelledby="analysis-title"
    onCancel={e=>{e.preventDefault();onClose();}}
    onKeyDown={e=>{
      if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
        e.preventDefault(); jump(index+(e.key==='ArrowRight'?1:-1));
      }
    }}>
    <header className="analysis-top">
      <h2 id="analysis-title">{text('대전 분석','Game analysis')}</h2>
      <span role="status">{failed?text('분석 중단','Analysis stopped'):done?text('분석 완료','Complete'):text('분석 중','Analyzing')} · {results.length} / {moves.length}</span>
      <button onClick={onClose}><X/>{text('닫기','Close')}</button>
    </header>
    <div className="analysis-grid">
      <section className="analysis-summary">
        <h3>{text('대전 흐름','Evaluation')}</h3>
        <div className="analysis-chart" onClick={event=>{
          const rect=event.currentTarget.getBoundingClientRect();
          jump(Math.round((event.clientX-rect.left)*moves.length/rect.width)-1);
        }}>
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 100H1000" stroke="#91a2ae" strokeWidth="2"/>
            <polyline points={'0,100 '+points} fill="none" stroke="#f4d293" strokeWidth="5"/>
            <path d={`M${x(index)} 0v200`} stroke="white" strokeWidth="4"/>
          </svg>
          <small>{text('백 우세','White')}</small><small>{text('흑 우세','Black')}</small>
        </div>
        <div className="analysis-counts"><b>{text('수 평가','Move quality')}</b><b>{text('백','White')}</b><b>{text('흑','Black')}</b></div>
        {gradeKeys.map(key=><button key={key} className="analysis-counts" disabled={!counts.w[key]&&!counts.b[key]}
          onClick={()=>{
            const next = results.findIndex((r,i)=>i>index && r.grade===key);
            jump(next<0?results.findIndex(r=>r.grade===key):next);
          }}>
          <span><i style={{background:grades[key][3]}}>{grades[key][0]}</i>{label(key)}</span>
          <b>{counts.w[key]??0}</b><b>{counts.b[key]??0}</b>
        </button>)}
        <p>{text('평가 항목을 누르면 해당 수로 이동합니다.','Select a category to jump to its moves.')}</p>
        <p>{text('기물 교환과 체크가 이어지면 추가로 탐색합니다. 폰 1개는 약 1점입니다.','Search extends through exchanges and checks. One pawn ≈ 1 point.')}</p>
      </section>
      <section className="analysis-center">
        <MatchReview game={game} players={players} initialPly={index+1} flipped={reverse} viewer={reverse?'b':'w'}
          analysis={{symbol:preview?'★':grade?.[0],color:preview?grades.best[3]:grade?.[3],alternative:preview?current?.candidate:undefined}}/>
        <nav>
          <button disabled={!index} aria-label={text('첫 수','First move')} onClick={()=>jump(0)}><ChevronsLeft/></button>
          <button disabled={!index} aria-label={text('이전 수','Previous move')} onClick={()=>jump(index-1)}><ChevronLeft/></button>
          <strong>{index+1} / {moves.length}</strong>
          <button disabled={index===moves.length-1} aria-label={text('다음 수','Next move')} onClick={()=>jump(index+1)}><ChevronRight/></button>
          <button disabled={index===moves.length-1} aria-label={text('마지막 수','Last move')} onClick={()=>jump(moves.length-1)}><ChevronsRight/></button>
          <button aria-label={text('보드 뒤집기','Flip board')} onClick={()=>setReverse(!reverse)}><RotateCw/></button>
        </nav>
      </section>
      <section className="analysis-detail">
        <div className="analysis-focus">
          <strong>{index+1}. {side(index)} · {t(moves[index].san)}</strong>
          {grade ? <>
            <h3 style={{color:grade[3]}}>{grade[0]} {label(current.grade)}</h3>
            <p>{reason}</p>
            {current.continuation.length>0 && <p>{text('예상 진행','Likely line')} · {current.continuation.map(san=>t(san)).join(' → ')}</p>}
            {current.limited && <p>{text('대상이 많은 스킬은 일부 후보만 검토했어요.','Some skill targets were sampled.')}</p>}
            {current.loss>0 && <button aria-pressed={preview} onClick={()=>setPreview(!preview)}>
              {preview?text('실전 수로 돌아가기','Show played move'):text('추천 수 보기','Try suggestion')+' · '+t(current.best)}
            </button>}
          </> : <p>{failed?text('이 수를 분석하지 못했어요.','Analysis unavailable.'):text('분석을 기다리고 있어요.','Waiting for analysis…')}</p>}
        </div>
        <h3>{text('대전 기록','Move list')}</h3>
        <div className="analysis-list" ref={rows}>
          {moves.map((move,i)=>{
            const key=results[i]?.grade;
            return <button key={i} onClick={()=>jump(i)} aria-current={index===i?'step':undefined}>
              <small>{i+1}</small><b>{side(i)}</b><span>{t(move.san)}</span>
              <strong style={{color:key&&grades[key][3]}}>{key?grades[key][0]+' '+label(key):'…'}</strong>
            </button>;
          })}
        </div>
      </section>
    </div>
  </dialog>;
}
