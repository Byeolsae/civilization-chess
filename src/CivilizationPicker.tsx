import { draftCivilizationIds, isDraftCivilization } from './draftRoster';
import { civilizationIntros } from './civilizationIntros';
import DeveloperModeToggle from './DeveloperModeToggle';
import { useDeveloperMode } from './developerMode';
import ProgressFilters from './ProgressFilters';
import { civilizationProgress, defaultProgressFilter, matchesProgress } from './civilizationProgress';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { Search, Check, Crown, Globe2 } from 'lucide-react';
import { civilizations, civilizationAppearance, regions } from './civilizations';
import CivilizationIcon, { hasCivilizationIcon } from './CivilizationIcon';
import { civilizationMedia } from './civilizationMedia';
import { civilizationReadiness, readinessLabels } from './civilizationReadiness';
import { translateUi as t, useLocale, localize, localizedPair } from './i18n';
import { categories, skills, type Category } from './draft';
import Piece from './Piece';
import SceneImage from './SceneImage';
import SkillSymbol from './SkillSymbol';
import { filterCivilizations, type RegionFilter } from './civilizationFilters';
import type { MatchSettings } from './matchSettings';

export function BanMark(){
  return <svg className="ban-mark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <rect className="ban-outline" x="1" y="1" width="98" height="98" fill="none" stroke="#ff4545" strokeWidth="2" pathLength="1"/>
    <path d="M5 95L95 5" pathLength="1"/>
  </svg>;
}

export default function CivilizationPicker({onPreview,banned=[],choice,color,disabled,onChoose,picks,settings,rosterOnly=false}:{onPreview?:(id:string|null)=>void;banned?:string[];rosterOnly?:boolean;picks:string[];settings:MatchSettings;choice:string|null;color:Color;disabled:boolean;onChoose:(id:string)=>void}) {
  const locale=useLocale();
  const developerMode=useDeveloperMode();
  const text=(ko:string,en:string)=>locale==='ko'?ko:localize(en);
  const [query,setQuery]=useState('');
  const [region,setRegion]=useState<RegionFilter>('전체');
  const [progressFilter,setProgressFilter]=useState({...defaultProgressFilter});
  const candidates=useMemo(()=>filterCivilizations(query,region).filter(c=>isDraftCivilization(c.id)),[query,region,locale]);
  const visible=useMemo(()=>candidates.filter(c=>!developerMode||matchesProgress(civilizationProgress(c.id),progressFilter)),[candidates,developerMode,progressFilter]);
  const gridRef=useRef<HTMLDivElement>(null);
  const [capacity,setCapacity]=useState({columns:9,rows:3});
  const [page,setPage]=useState(0);
  useEffect(()=>{
    if(!rosterOnly||!gridRef.current)return;
    const observer=new ResizeObserver(([entry])=>{
      const columns=Math.min(developerMode ? 13 : 9,Math.max(1,Math.floor((entry.contentRect.width+6)/(developerMode ? 142 : 226))));
      const rows=developerMode ? 1 : 3;
      setCapacity(old=>old.columns===columns&&old.rows===rows?old:{columns,rows});
    });
    observer.observe(gridRef.current);
    return()=>observer.disconnect();
  },[rosterOnly,developerMode]);
  const pageSize=capacity.columns*capacity.rows;
  const pageCount=Math.max(1,Math.ceil(visible.length/pageSize));
  const currentPage=Math.min(page,pageCount-1);
  useEffect(()=>{setPage(0);onPreview?.(null);},[query,region,progressFilter,pageSize,onPreview]);
  const pageItems=rosterOnly?visible.slice(currentPage*pageSize,(currentPage+1)*pageSize):visible;
  return <div className={rosterOnly?"civ-roster-only":"civ-pick-layout duel-pick-layout"}>
    {!rosterOnly&&<DraftCivilizationCard side="w" {...{color,choice,picks,settings}}/>}
    <div className="civ-pick-roster">
      <div className="civ-continent-filter" role="group" aria-label={text('대륙별 문명 필터','Filter by continent')}>{(['전체',...regions] as RegionFilter[]).map(item=><button key={item} aria-pressed={region===item} onClick={()=>setRegion(item)}>{item==='전체'&&<Globe2 size={15}/>}<span>{t(item)}</span></button>)}</div>
      <div className="civ-pick-dev-tools"><DeveloperModeToggle/></div>
      <div className="civ-pick-search"><Search size={18} aria-hidden="true"/><input aria-label={text('문명 이름 검색','Search civilizations')} placeholder={text('문명 이름 검색','Search civilizations')} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button onClick={()=>setQuery('')} aria-label={text('검색 지우기','Clear search')}>×</button>}<span aria-live="polite">{visible.length} / {draftCivilizationIds.length}</span></div>
      {developerMode&&<ProgressFilters compact value={progressFilter} onChange={setProgressFilter} ids={candidates.map(c=>c.id)}/>}
      <div ref={gridRef} style={rosterOnly?{gridTemplateColumns:`repeat(${capacity.columns},minmax(0,1fr))`,gridTemplateRows:`repeat(${capacity.rows},minmax(0,1fr))`}:undefined} className="civ-pick-grid" role="group" aria-label={text('문명 목록','Civilizations')}>
        {pageItems.map(c=><button key={c.id} className={`civ-pick-tile theme-${civilizationAppearance[c.id]}`} aria-label={`${t(c.name)} ${banned.includes(c.id)?text('금지','banned'):text('선택','select')}`} aria-pressed={choice===c.id} disabled={disabled||banned.includes(c.id)} data-banned={banned.includes(c.id)}
          onPointerEnter={e=>{if(e.pointerType==='mouse'&&!disabled&&!choice&&!banned.includes(c.id))onPreview?.(c.id);}}
          onPointerLeave={()=>onPreview?.(null)}
          onFocus={e=>{if(!choice&&e.currentTarget.matches(':focus-visible'))onPreview?.(c.id);}}
          onBlur={()=>onPreview?.(null)}
          onClick={()=>onChoose(c.id)}>
          {rosterOnly && !developerMode && <img className="pick-landscape" src={civilizationMedia[c.id]?.background ?? '/media/ai-ranks/easy.webp'} alt="" draggable={false}/>}
          <span className="civ-pick-emblem">{hasCivilizationIcon(c.id)?<CivilizationIcon civilization={c.id} color={color} size={58}/>:<span className="civ-pick-initial">{t(c.name).slice(0,1)}</span>}</span>
          {banned.includes(c.id)&&<BanMark/>}
          <strong>{t(c.name)}</strong>{developerMode&&<small className={`civ-pick-status ${civilizationReadiness(c.id)}`}>{t(readinessLabels[civilizationReadiness(c.id)])}</small>}{choice===c.id&&<Check className="civ-pick-check" size={15}/>}
        </button>)}
        {!visible.length&&<p className="civ-pick-empty">{text('조건에 맞는 문명이 없어요. 검색어나 필터를 바꿔보세요.','No civilizations found. Change your search or filters.')}</p>}
      </div>
      {rosterOnly&&pageCount>1&&<nav className="civ-pick-pages" aria-label={text('문명 목록 페이지','Civilization pages')}><button disabled={currentPage===0} onClick={()=>setPage(currentPage-1)} aria-label={text('이전 문명 페이지','Previous civilizations')}>‹</button><span aria-live="polite">{currentPage+1} / {pageCount}</span><button disabled={currentPage===pageCount-1} onClick={()=>setPage(currentPage+1)} aria-label={text('다음 문명 페이지','Next civilizations')}>›</button></nav>}
    </div>
    {!rosterOnly&&<DraftCivilizationCard side="b" {...{color,choice,picks,settings}}/>}
  </div>;
}

export function DraftCivilizationCard({side,color,choice,picks,settings,skillStage=false,ready=false}:{ready?:boolean;side:Color;color:Color;choice:string|null;picks:string[];settings:MatchSettings;skillStage?:Category|false}) {
    const locale=useLocale();
  const developerMode=useDeveloperMode();
    const text=(ko:string,en:string)=>locale==='ko'?ko:localize(en);
    const index=side==='w'?0:1;
    const active=!ready&&color===side;
    const selected=civilizations.find(c=>c.id===(!skillStage&&active&&choice?choice:picks[index]));
    const locked=!!picks[index];
    const showFallback=!!selected&&!skillStage&&!ready&&!civilizationMedia[selected.id]?.background;
    const owner=settings.mode==='spectate'?'AI':settings.mode==='local'?text(`플레이어 ${index+1}`,localize('Player {0}').replace('{0}',String(index+1))):side===settings.humanColor?text('나','You'):settings.mode==='ai'?'AI':text('상대','Opponent');
    return <aside className={`duel-civ-card side-${side} ${active?'is-picking':''} ${locked?'is-locked':''} ${skillStage?'in-skill-stage':''} ${selected?`theme-${civilizationAppearance[selected.id]}`:''}`} data-civilization={selected?.id} aria-label={`${owner} ${text('문명 카드','civilization card')}`}>
      <div className="duel-card-art" aria-hidden="true">
        {!skillStage&&!ready&&<SceneImage visible={showFallback} className={showFallback?'visible':''} src="/media/ai-ranks/easy.webp"/>}
        {civilizations.filter(c=>civilizationMedia[c.id]?.background).map(c=><SceneImage key={c.id} visible={selected?.id===c.id} className={selected?.id===c.id?'visible':''} src={civilizationMedia[c.id]!.background!}/>)}
      </div>
      <div className="duel-card-owner"><span className={`side-dot ${side}`}/><b>{owner}</b><small>{text(side==='w'?'백':'흑',side==='w'?'WHITE':'BLACK')}</small></div>
      <span className="duel-card-state">{ready?text('대전 준비 완료','READY TO BATTLE'):skillStage?(active?text(`${categories.find(c=>c.id===skillStage)?.name} 선택 중`,'CHOOSING'):text('상대 선택 대기','WAITING')):locked?<><Check size={14}/>{text('선택 확정','LOCKED IN')}</>:active?text('문명 선택 중','CHOOSING'):text('선택 대기','WAITING')}</span>
      <div className="duel-card-identity" key={selected?.id??'empty'}><div className="civ-pick-hero">{selected&&hasCivilizationIcon(selected.id)?<CivilizationIcon civilization={selected.id} color={side} size={128}/>:<Crown size={80} strokeWidth={1}/>}</div><small>{selected?.english??localize(side==='w'?'WHITE':'BLACK')}</small><h2>{selected?t(selected.name):active?text('문명을 선택하세요','Choose a civilization'):text('선택 대기','Waiting')}</h2>
      {selected?<>{!skillStage&&!ready&&civilizationIntros[selected.id]&&<p className="civ-selection-intro" tabIndex={0} role="region" aria-label={text(`${selected.name} 소개`, `${selected.english} introduction`)}>{localizedPair(civilizationIntros[selected.id]!,locale)}</p>}{developerMode&&<span className={`readiness-badge ${civilizationReadiness(selected.id)}`}>{t(readinessLabels[civilizationReadiness(selected.id)])}</span>}<div className="civ-pick-pieces">{(['r','n','b','q','k','p'] as const).map(type=><Piece key={type} type={type} color={side} civilization={selected.id}/>)}</div>{skillStage&&<div className="civ-card-skill-icons">{categories.map((category,categoryIndex)=>{
        const picked=skills[selected.id][category.id].find(skill=>skill.id===picks[2+categoryIndex*2+index]);
        const current=active&&skillStage===category.id;
        const name=picked?t(picked.name):current?text('선택 중','Choosing'):text('선택 대기','Not selected');
        return <div key={category.id} className="draft-skill-row" data-current={current} data-filled={!!picked}>
          <span className="civ-card-skill-art" aria-hidden="true">{picked?(<SkillSymbol skill={picked} color={side} civilization={selected.id}/>):<span className="civ-card-skill-empty">{categoryIndex+1}</span>}</span>
          <span className="draft-skill-label"><small>{t(category.name)}</small><strong>{name}</strong></span>
        </div>;
      })}</div>}</>:<p>{active?text('문명 위에 마우스를 올려 미리 볼 수 있습니다.','Hover over a civilization to preview it.'):owner}</p>}</div>
    </aside>;
  }
