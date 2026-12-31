import SystemNotice from './SystemNotice';
import { moveLabel } from './turnNotation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, History, RotateCw, X } from 'lucide-react';
import type { Color } from 'chess.js';
import { categories, skills } from './draft';
import { civilizations } from './game';
import { translateUi as t, useLocale } from './i18n';
import { aiDifficulty, difficultyEnglish, difficultyNames, isAiSide } from './matchSettings';
import { listRecords, openRecord, personalResult, type RecordSummary } from './matchArchive';
import { civilizationMedia } from './civilizationMedia';
import CivilizationIcon, { civilizationEmblem, hasCivilizationIcon } from './CivilizationIcon';
import MatchReview from './MatchReview';
import './gameAnalysis.css';
import './matchArchive.css';

const modes = {ai:['AI 대전','Versus AI'], online:['온라인','Online'], local:['로컬 2인','Local'], spectate:['AI 관전','AI vs AI']};
type Replay = NonNullable<Awaited<ReturnType<typeof openRecord>>>;
function Side({record,side,landscape=false}:{record:RecordSummary;side:Color;landscape?:boolean}) {
  const ko = useLocale()==='ko';
  const {players,settings,loadouts} = record;
  const civ = players[side];
  const name = civilizations.find(c=>c.id===civ)?.name;
  const rank = isAiSide(settings,side) ? 'AI · '+(ko?difficultyNames:difficultyEnglish)[aiDifficulty(settings,side)]
    : personalResult(record) && settings.humanColor===side ? (ko?'나':'You') : '';
  const scene = civilizationMedia[civ]?.background;
  const image = scene || (hasCivilizationIcon(civ) ? '/civilizations/'+civilizationEmblem(civ)+'-'+side+'.svg' : null);
  return <div className="archive-side">
    {landscape && <div className="archive-art">{image && <img className={scene?'archive-scene':'archive-watermark'} src={image} alt="" loading="lazy"/>}</div>}
    <CivilizationIcon civilization={civ} color={side} size={38}/>
    <div><strong>{t(side==='w'?'백':'흑')} · {t(name)}</strong> <small>{rank}</small>
    <div className="archive-skills">{categories.map(cat=>{
      const skill = skills[civ][cat.id].find(s=>s.id===loadouts?.[side][cat.id]);
      return <span key={cat.id} title={skill?t(skill.description):undefined}>
        <small>{ko?cat.name:cat.english}</small> {skill?t(skill.name):'—'}
      </span>;
    })}</div></div>
  </div>;
}

function Result({record}:{record:RecordSummary}) {
  const ko = useLocale()==='ko';
  const outcome = personalResult(record);
  const win = record.winner==='w' ? (ko?'백 승리':'White wins') : (ko?'흑 승리':'Black wins');
  return <strong className={'archive-result '+(outcome??'neutral')}>
    {!record.winner?t('무승부'):outcome==='win'?(ko?'승리':'Win'):outcome==='loss'?(ko?'패배':'Loss'):win}
  </strong>;
}

function ReplayDialog({match,record,close}:{match:Replay;record:RecordSummary;close:()=>void}) {
  const ko=useLocale()==='ko';
  const dialog=useRef<HTMLDialogElement>(null);
  const [ply,setPly]=useState(0);
  const [flip,setFlip]=useState(!!personalResult(record) && record.settings.humanColor==='b');
  const moves=match.game.history({verbose:true});
  const jump=(n:number)=>setPly(Math.max(0,Math.min(moves.length,n)));
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useEffect(()=>{dialog.current?.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});},[ply]);
  return createPortal(<dialog className="game-analysis archive-replay" ref={dialog} aria-labelledby="archive-title"
    onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(ply+(e.key==='ArrowRight'?1:-1));}
    }}>
    <header className="analysis-top"><h2 id="archive-title">{ko?'대전 복기':'Match replay'}</h2>
      <div><Result record={record}/><span>{t(record.detail)}</span></div><button onClick={close}><X/>{ko?'닫기':'Close'}</button>
    </header>
    <div className="analysis-grid">
      <section className="analysis-summary"><h3>{ko?'문명과 스킬':'Civilizations & skills'}</h3>
        <Side record={record} side="w"/><Side record={record} side="b"/>
        <p>{ko?'방향키 ← → 로 한 수씩 이동할 수 있어요.':'Use ← and → to step through the game.'}</p>
      </section>
      <section className="analysis-center">
        <MatchReview game={match.game} players={match.players} initialPly={ply} flipped={flip} viewer={flip?'b':'w'}/>
        <nav>
          <button disabled={!ply} onClick={()=>jump(0)} aria-label={t('처음으로')}><ChevronsLeft/></button>
          <button disabled={!ply} onClick={()=>jump(ply-1)} aria-label={t('이전 수')}><ChevronLeft/></button>
          <strong>{ply} / {moves.length}</strong>
          <button disabled={ply===moves.length} onClick={()=>jump(ply+1)} aria-label={t('다음 수')}><ChevronRight/></button>
          <button disabled={ply===moves.length} onClick={()=>jump(moves.length)} aria-label={ko?'마지막 수':'Last move'}><ChevronsRight/></button>
          <button onClick={()=>setFlip(!flip)} aria-label={t('보드 뒤집기')}><RotateCw/></button>
        </nav>
      </section>
      <section className="analysis-detail"><h3>{t('대전 기록')}</h3>
        <div className="analysis-list">
          <button onClick={()=>jump(0)} aria-current={ply===0?'step':undefined}><small>0</small>{ko?'시작 배치':'Initial position'}</button>
          {moves.map((m,i)=><button key={i} onClick={()=>jump(i+1)} aria-current={ply===i+1?'step':undefined}>
            <small>{moveLabel(m)}</small><b>{t(m.color==='w'?'백':'흑')}</b><span>{t(m.san)}</span>
          </button>)}
        </div>
      </section>
    </div>
  </dialog>,document.body);
}

export default function MatchArchive() {
  const ko=useLocale()==='ko';
  const [records,setRecords]=useState<RecordSummary[]>();
  const [filter,setFilter]=useState('all');
  const [failed,setFailed]=useState(false);
  const [replay,setReplay]=useState<{match:Replay;record:RecordSummary}>();
  function loadRecords() {
    setFailed(false);
    void listRecords().then(setRecords).catch(()=>setFailed(true));
  }
  useEffect(loadRecords,[]);
  const stats={win:0,loss:0,draw:0};
  for(const record of records??[]){
    const result=personalResult(record);
    if(result) stats[result]++;
  }
  async function review(record:RecordSummary) {
    setFailed(false);
    try {
      const match=await openRecord(record.id);
      if(match) setReplay({record,match});
      else setFailed(true);
    } catch {setFailed(true);}
  }
  const visible=records?.filter(r=>filter==='all'||filter===r.settings.mode);
  return <div className="archive-panel">
    <div className="archive-overview">
      <strong>{ko?'개인 전적':'Your results'}　<span>{ko?stats.win+'승  '+stats.loss+'패  '+stats.draw+'무':stats.win+' W · '+stats.loss+' L · '+stats.draw+' D'}</span></strong>
      <small>{ko?'AI 대전 · 온라인 기준  /  이 브라우저에 저장':'Versus AI and online only · Saved in this browser'}</small>
      <select aria-label={ko?'대전 종류':'Match type'} value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="all">{ko?'전체 대전':'All matches'}</option>
        {Object.entries(modes).map(([id,label])=><option key={id} value={id}>{label[ko?0:1]}</option>)}
      </select>
    </div>
    {failed&&<SystemNotice kind="storage" onRetry={records ? undefined : loadRecords}>{ko?'대전 기록을 불러올 수 없어요.':'Could not load match records.'}</SystemNotice>}
    <div className="archive-list" key={filter}>
      {visible?.length===0&&<div className="social-empty"><History size={44}/><h2>{ko?'아직 대전 기록이 없어요':'No matches yet'}</h2><p>{ko?'대전이 끝나면 이곳에서 결과를 확인하고 복기할 수 있어요.':'Completed matches and replays will appear here.'}</p></div>}
      {visible?.map(r=><article key={r.id}>
        <div className="archive-meta"><Result record={r}/><b>{modes[r.settings.mode][ko?0:1]}</b>
          <small>{new Date(r.date).toLocaleString(ko?'ko-KR':'en-US',{dateStyle:'short',timeStyle:'short'})}</small>
          <small>{r.count}{ko?'수':' moves'} · {t(r.detail.split(' · ')[0])}</small>
        </div>
        <Side landscape record={r} side="w"/><Side landscape record={r} side="b"/>
        <button onClick={()=>void review(r)}><History size={18}/>{ko?'복기':'Replay'}</button>
      </article>)}
    </div>
    {replay&&<ReplayDialog {...replay} close={()=>setReplay(undefined)}/>}
  </div>;
}
