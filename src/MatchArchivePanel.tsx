import { rankHistory } from './rank';
import SystemNotice from './SystemNotice';
import { moveLabel } from './turnNotation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Crown, History, RotateCw, Search, X } from 'lucide-react';
import type { Color } from 'chess.js';
import { categories, skills } from './draft';
import { civilizations } from './game';
import { translateUi as t, useLocale, localize, moveCount } from './i18n';
import { aiDifficulty, difficultyEnglish, difficultyNames, isAiSide } from './matchSettings';
import { listRecords, openRecord, personalResult, type RecordSummary } from './matchArchive';
import { civilizationMedia } from './civilizationMedia';
import CivilizationIcon, { civilizationEmblem, hasCivilizationIcon } from './CivilizationIcon';
import SkillSymbol from './SkillSymbol';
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
  const rank = isAiSide(settings,side) ? 'AI · '+localize((ko?difficultyNames:difficultyEnglish)[aiDifficulty(settings,side)])
    : personalResult(record) && settings.humanColor===side ? (ko?'나':localize('You')) : '';
  const scene = civilizationMedia[civ]?.background;
  const image = scene || (hasCivilizationIcon(civ) ? '/civilizations/'+civilizationEmblem(civ)+'-'+side+'.svg' : null);
  return <div className="archive-side">
    {landscape && <div className="archive-art">{image && <img className={scene?'archive-scene':'archive-watermark'} src={image} alt="" loading="lazy"/>}</div>}
    {!landscape && <CivilizationIcon civilization={civ} color={side} size={38}/>}
    <div className="archive-team">
    <div className="archive-name">
      {landscape && <CivilizationIcon civilization={civ} color={side} size={38}/>}
      <strong>{t(side==='w'?'백':'흑')} · {t(name)}</strong> {rank && <small>{rank}</small>}
      {landscape && record.winner===side && <Crown size={20} aria-label={ko?'승자':localize('Winner')}/>}
    </div>
    {landscape && !loadouts ? <small>{ko?'클래식 체스':localize('Classic chess')}</small> :
    <div className="archive-skills">{categories.map(cat=>{
      const skill = skills[civ][cat.id].find(s=>s.id===loadouts?.[side][cat.id]);
      return <span key={cat.id} title={skill?(ko?cat.name:localize(cat.english))+' · '+t(skill.description):undefined}>
        {landscape && skill ? <span className="archive-symbol"><SkillSymbol skill={skill} color={side} civilization={civ}/></span> : <small>{ko?cat.name:localize(cat.english)}</small>}
        {skill?t(skill.name):'—'}
      </span>;
    })}</div>}</div>
  </div>;
}

function Result({record,change}:{record:RecordSummary;change?:number}) {
  const ko = useLocale()==='ko';
  const outcome = personalResult(record);
  const win = record.winner==='w' ? (ko?'백 승리':localize('White wins')) : (ko?'흑 승리':localize('Black wins'));
  return <strong className={'archive-result '+(outcome??'neutral')}>
    {!record.winner?t('무승부'):outcome==='win'?(ko?'승리':localize('Win')):outcome==='loss'?(ko?'패배':localize('Loss')):win}
    {change!==undefined&&<small> · {change>0?'+':''}{change} RP</small>}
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
    <header className="analysis-top"><h2 id="archive-title">{ko?'대전 복기':localize('Match replay')}</h2>
      <div><Result record={record}/><span>{t(record.detail)}</span></div><button onClick={close}><X/>{ko?'닫기':localize('Close')}</button>
    </header>
    <div className="analysis-grid">
      <section className="analysis-summary"><h3>{ko?'문명과 스킬':localize('Civilizations & skills')}</h3>
        <Side record={record} side="w"/><Side record={record} side="b"/>
        <p>{ko?'방향키 ← → 로 한 수씩 이동할 수 있어요.':localize('Use ← and → to step through the game.')}</p>
      </section>
      <section className="analysis-center">
        <MatchReview game={match.game} players={match.players} initialPly={ply} flipped={flip} viewer={flip?'b':'w'}/>
        <nav>
          <button disabled={!ply} onClick={()=>jump(0)} aria-label={t('처음으로')}><ChevronsLeft/></button>
          <button disabled={!ply} onClick={()=>jump(ply-1)} aria-label={t('이전 수')}><ChevronLeft/></button>
          <strong>{ply} / {moves.length}</strong>
          <button disabled={ply===moves.length} onClick={()=>jump(ply+1)} aria-label={t('다음 수')}><ChevronRight/></button>
          <button disabled={ply===moves.length} onClick={()=>jump(moves.length)} aria-label={ko?'마지막 수':localize('Last move')}><ChevronsRight/></button>
          <button onClick={()=>setFlip(!flip)} aria-label={t('보드 뒤집기')}><RotateCw/></button>
        </nav>
      </section>
      <section className="analysis-detail"><h3>{t('대전 기록')}</h3>
        <div className="analysis-list">
          <button onClick={()=>jump(0)} aria-current={ply===0?'step':undefined}><small>0</small>{ko?'시작 배치':localize('Initial position')}</button>
          {moves.map((m,i)=><button key={i} onClick={()=>jump(i+1)} aria-current={ply===i+1?'step':undefined}>
            <small>{moveLabel(m)}</small><b>{t(m.color==='w'?'백':'흑')}</b><span>{t(m.san)}</span>
          </button>)}
        </div>
      </section>
    </div>
  </dialog>,document.body);
}

export default function MatchArchive() {
  const locale = useLocale();
  const ko = locale === 'ko';
  const [records,setRecords]=useState<RecordSummary[]>();
  const [filter,setFilter]=useState('all');
  const [result,setResult]=useState('all');
  const [query,setQuery]=useState('');
  const [oldest,setOldest]=useState(false);
  const clear=()=>{setFilter('all');setResult('all');setQuery('');};
  const [failed,setFailed]=useState(false);
  const [replay,setReplay]=useState<{match:Replay;record:RecordSummary}>();
  function loadRecords() {
    setFailed(false);
    void listRecords().then(setRecords).catch(()=>setFailed(true));
  }
  useEffect(loadRecords,[]);
  const changes = useMemo(()=>rankHistory(records??[]).changes,[records]);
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
  const personal=stats.win+stats.loss+stats.draw;
  const percent=(n:number)=>personal?100*n/personal:0;
  const search=useMemo(()=>records?.map(record=>{
    const names=(['w','b'] as const).flatMap(side=>{
      const id=record.players[side];
      const civ=civilizations.find(c=>c.id===id);
      const skillNames=categories.map(cat=>skills[id][cat.id].find(s=>s.id===record.loadouts?.[side][cat.id])?.name);
      return [civ?.name,civ?.english,civ && t(civ.name),...skillNames,...skillNames.map(name=>name && t(name))];
    });
    return {record,text:names.join(' ').toLowerCase()};
  }),[records,locale]);
  const terms=query.trim().toLowerCase().split(/\s+/);
  const visible=search?.filter(({record:r,text})=>{
    if(filter!=='all' && filter!==r.settings.mode) return false;
    if(result!=='all' && (result==='draw'?!!r.winner:result!==personalResult(r) && result!==r.winner)) return false;
    return terms.every(q=>text.includes(q));
  }).map(item=>item.record);
  if(oldest) visible?.reverse();
  const labels=ko?['전체 결과','내 승리','내 패배','무승부','백 승리','흑 승리']:['All results','My wins','My losses','Draws','White wins','Black wins'].map(x=>localize(x));
  const placeholder=ko?'문명 또는 스킬 검색':localize('Search civilizations or skills');
  return <div className="archive-panel">
    <aside className="archive-overview">
      <strong>{ko?'개인 전적':localize('My results')}</strong>
      <div className="archive-score">
        <div className="archive-rate" style={{background:personal?
          'conic-gradient(#93dbc4 '+percent(stats.win)+'%,#f2988b 0 '+percent(stats.win+stats.loss)+'%,#b5c3da 0)':'#ffffff26'}}>
          <div><b>{personal?Math.round(percent(stats.win))+'%':'—'}</b>{ko?'승률':localize('Win rate')}</div>
        </div>
        <dl>{(['win','loss','draw'] as const).map((outcome,i)=>
          <div key={outcome}><dt>{(ko?['승리','패배','무승부']:['Wins','Losses','Draws'].map(x=>localize(x)))[i]}</dt><dd>{stats[outcome]}</dd></div>)}</dl>
      </div>
      <small>{ko?'AI 대전 · 온라인 기준':localize('Versus AI and online only')}</small>
      <div className="archive-filters">
        <label>{ko?'대전 종류':localize('Match type')}
          <select value={filter} onChange={e=>setFilter(e.target.value)}>
            <option value="all">{ko?'전체 대전':localize('All matches')}</option>
            {Object.entries(modes).map(([id,label])=><option key={id} value={id}>{localize(label[ko?0:1])}</option>)}
          </select>
        </label>
        <label>{ko?'대전 결과':localize('Result')}
          <select value={result} onChange={e=>setResult(e.target.value)}>
            {['all','win','loss','draw','w','b'].map((id,i)=><option key={id} value={id}>{labels[i]}</option>)}
          </select>
        </label>
      </div>
      <small>{ko?'이 브라우저에 저장된 기록입니다.':localize('Records are stored in this browser.')}</small>
    </aside>
    <div className="archive-feed">
      <div className="archive-tools">
        <strong aria-live="polite">{ko?'대전 기록':localize('Matches')}　{visible?.length??0}</strong>
        <label><Search size={20}/><input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <button onClick={()=>setOldest(!oldest)}><ChevronRight size={18} style={{transform:oldest?'rotate(-90deg)':'rotate(90deg)'}}/>{oldest?(ko?'오래된순':localize('Oldest first')):(ko?'최신순':localize('Latest first'))}</button>
      </div>
      {failed&&<SystemNotice kind="storage" onRetry={records ? undefined : loadRecords}>{ko?'대전 기록을 불러올 수 없어요.':localize('Could not load match records.')}</SystemNotice>}
      <div className="archive-list" key={JSON.stringify([filter,result,query,oldest])}>
        {!records && !failed && <div role="status">{ko?'기록 불러오는 중…':localize('Loading matches…')}</div>}
        {visible?.length===0&&<div className="social-empty"><History size={44}/>
          {records?.length ? <><h2>{ko?'조건에 맞는 대전이 없어요':localize('No matching games')}</h2>
            <button onClick={clear}><RotateCw size={18}/>{ko?'검색과 필터 초기화':localize('Clear search and filters')}</button></>
            : <><h2>{ko?'아직 대전 기록이 없어요':localize('No matches yet')}</h2><p>{ko?'대전이 끝나면 이곳에서 결과를 확인하고 복기할 수 있어요.':localize('Completed matches and replays will appear here.')}</p></>}
        </div>}
        {visible?.map(r=><article key={r.id} data-result={personalResult(r)??'neutral'}>
          <div className="archive-meta">
            <Result record={r} change={r.serverRP===undefined?changes.get(r.id):r.serverRP??undefined}/><b>{localize(modes[r.settings.mode][ko?0:1])} · {moveCount(r.count)}</b>
            <small title={t(r.detail)}>{t(r.detail.split(' · ')[0])}</small>
            <time>{new Date(r.date).toLocaleString(locale,{dateStyle:'short',timeStyle:'short'})}</time>
          </div>
          <Side landscape record={r} side="w"/><Side landscape record={r} side="b"/>
          <button onClick={()=>void review(r)}><History size={22}/>{ko?'복기':localize('Replay')}</button>
        </article>)}
      </div>
    </div>
    {replay&&<ReplayDialog {...replay} close={()=>setReplay(undefined)}/>}
  </div>;
}
