import { formatMessage, translateUi, localize, useLocale } from './i18n';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { Chess, Color } from 'chess.js';
import { boardEvaluation, evaluationShare, evaluationLabel } from './boardEvaluation';
import type { LiveAnalysis } from './liveAnalysis';
import './evaluationBar.css';
import CivilizationIcon from './CivilizationIcon';
import { EyeOff, Scale } from 'lucide-react';
import { civilizationAppearance, civilizations } from './civilizations';
import type { Players } from './game';
import palettes from '../scripts/piece-palettes.json';
const piecePalettes: Record<string, Record<Color, { fill: string; line: string }>> = palettes;

export default function EvaluationBar({ game, revision, resigned, flipped, viewer, players, analysis, ply }: {
  game: Chess; revision: number; resigned: Color | null; flipped: boolean; viewer: Color; players: Players;
  analysis: LiveAnalysis; ply: number;
}) {
  const locale = useLocale();
  const ko = locale==='ko';
  const text = (kr:string,en:string) => ko ? kr : localize(en);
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
    : value.ended ? value.leader ? formatMessage('{0} 승리', [side]) : text('무승부','Draw')
    : magnitude>=90000 ? formatMessage('{0} 승리 수순', [side])
    : magnitude<25 ? text('대등','Equal')
    : formatMessage(magnitude<100 ? '{0} 약간 우세' : magnitude<300 ? '{0} 우세' : '{0} 크게 우세', [side]);
  const score = (raw:string) => locale==='de' ? raw.replace('.', ',') : raw;
  const initial = (color:Color) => color==='w' ? text('백','W') : text('흑','B');
  const label = !value ? '—' : value.ended ? value.leader ? text('승','Win') : '½' : score(value.label);
  const through = Math.min(results.length, ply);
  const scores = results.slice(Math.max(0, through - 20), through).map(r=>r.white);
  const previous = results[ply-2]?.white;
  const delta = !value?.ended && analyzed!==undefined && previous!==undefined && Math.max(Math.abs(previous),Math.abs(analyzed))<90000
    ? analyzed-previous : null;
  const source = value?.ended ? text('최종 결과','Final result') : analyzed!==undefined ? text('응수 분석 반영','Replies analyzed')
    : ply && !failed ? text('잠정 평가 · 분석 중','Estimate · Analyzing') : text('현재 배치 평가','Position estimate');
  const leader = value && (value.ended || magnitude >= 25) ? value.leader : null;
  const center = flipped ? share : 100-share;
  const point = (cp:number,i:number) => [5 + i*310/Math.max(1,scores.length-1), 95-.9*evaluationShare(cp)];
  const points = scores.map(point);
  const last = points.at(-1);
  const change = delta === null ? null : evaluationLabel(delta);
  const team = (color: Color) => {
    const civ = civilizations.find(c=>c.id===players[color]);
    return <span className="eval-team">
      <CivilizationIcon civilization={players[color]} color={color} size={29}/>
      {color==='w' ? text('백','White') : text('흑','Black')} · {translateUi(civ?.name ?? '')}
    </span>;
  };
  return <div ref={root} className="evaluation-wrap" style={{
    '--evaluation-white':white.fill,'--evaluation-black':black.fill,'--eval-center':center+'%'
  } as CSSProperties}>
    <button type="button" className={'evaluation-bar'+(flipped?' flipped':'')+(!value?' unavailable':'')}
      aria-label={text('우세 평가','Evaluation')+' · '+title+' '+label} aria-expanded={open} onClick={()=>setOpen(!open)}>
      <span className="eval-track" aria-hidden="true">
        <span className="evaluation-white" style={{height:share+'%'}}/>
        {[-500,-300,-100,0,100,300,500].map(cp=><span key={cp} className={'eval-tick'+(!cp?' mid':'')} style={{top:evaluationShare(cp)+'%'}}/>)}
      </span>
      <span className="evaluation-label" aria-hidden="true">
        <span>
          {!value ? <EyeOff size={23}/> : <>
            {leader ? <b data-side={leader}>{initial(leader)}</b> : <Scale size={19}/>}
            <strong>{label}</strong>
          </>}
        </span>
      </span>
    </button>
    {open && <div className="eval-details" role="status">
      <header><span>{text('우세 평가','Evaluation')}</span>{value && <small>{source}</small>}</header>
      <div className="eval-verdict"><strong>{title}</strong>{value && !value.ended && <b>{label}</b>}</div>
      {!value ? <p>{text('배치·결투·시야 제한 중에는 평가를 숨깁니다.','Hidden during setup, duels or restricted vision.')}</p> : <>
        <div className="eval-teams">{team('w')}{team('b')}</div>
        {scores.length>=2 && last && <>
          <svg className="eval-chart" viewBox="0 0 360 100" aria-label={text('최근 우세 변화','Recent evaluation trend')} role="img">
            <path d="M0 0H320V50H0Z" fill="#fcdeb0" fillOpacity=".06"/>
            <path d="M0 50H320V100H0Z" fill="#83b8e4" fillOpacity=".06"/>
            <path d="M0 50H320" stroke="#a9b5c5" strokeDasharray="4 5"/>
            <path d={'M5 50 L'+points.join(' ')+' L315 50Z'} fill="#edc580" fillOpacity=".19"/>
            <polyline points={points.join(' ')} fill="none" stroke="#f4d293" strokeWidth="2.5" strokeLinejoin="round"/>
            <circle cx={last[0]} cy={last[1]} r="4" fill="#fff1cd"/>
            <text x="340" y="24">{initial('w')}</text>
            <text x="340" y="90">{initial('b')}</text>
          </svg>
          <div className="eval-caption">
            <small>{formatMessage('최근 분석 {0}수', [scores.length])}</small>
            {delta!==null && <small>{text('직전 대비 ','Change ')}
              {change==='0.0' ? text('변동 없음','No change') : (delta>0 ? text('백 ','White ') : text('흑 ','Black '))+score(evaluationLabel(Math.abs(delta)))}
            </small>}
          </div>
        </>}
        <p>{text('+는 백 우세, −는 흑 우세입니다. 1점은 폰 한 개 정도의 가치입니다.','+ favors White, − favors Black. One point is about one pawn.')}</p>
      </>}
    </div>}
  </div>;
}
