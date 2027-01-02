import ProfilePhoto from './ProfilePhoto';
import './battleSetup.css';
import './menuPages.css';
import RuleOptions, {BanOptions} from './RuleOptions';
import {standard} from './matchRules';
import { PracticeContext } from './SkillPractice';
import FullscreenButton from './FullscreenButton';
import { browserName } from './rankClient';
import { ProfilePage, SocialPage } from './CommunityPages';
import SettingsPage from './SettingsPage';
import DeveloperModeToggle from './DeveloperModeToggle';
import { useDeveloperMode } from './developerMode';
import ProgressFilters from './ProgressFilters';
import { defaultProgressFilter, matchesProgress } from './civilizationProgress';
import { filterCivilizations } from './civilizationFilters';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Crown, Pause, Play, Globe2, Swords, Users, LockKeyhole, ScrollText } from 'lucide-react';
import { civilizations, civilizationAppearance, type Civilization } from './civilizations';
import CivilizationDetail, { type CivilizationDetailTab } from './CivilizationDetail';
import { civilizationMedia, MEDIA_SETTINGS_KEY, parseMediaPreferences } from './civilizationMedia';

import type { Skill } from './draft';

import { localize, translateUi as t, useLocale } from './i18n';
import LanguageSwitch from './LanguageSwitch';
import CivilizationIcon, { hasCivilizationIcon } from './CivilizationIcon';
import AiBattleMenu from './AiBattleMenu';
import { defaultSettings, type MatchSettings } from './matchSettings';
import './home.css';
import SceneImage from './SceneImage';
import { useBackgroundMusic } from './useBackgroundMusic';
import CivilizationProgress, { ProgressLegend } from './CivilizationProgressDisplay';
import { civilizationProgress, progressStage, progressStages } from './civilizationProgress';
import type { CSSProperties } from 'react';

const battleModes = [
  { id:'online', name:'온라인', english:'Online', description:'상대를 찾거나 친구와 대전하세요', hint:'Find an opponent or play with friends', icon:Globe2, art:civilizationMedia.greece?.background },
  { id:'ai', name:'AI 대전', english:'Versus AI', description:'AI와 대전하거나 AI 대전을 관전하세요', hint:'Challenge eight AI levels or watch AI vs AI', icon:Swords, art:'/media/ai-ranks/deity.webp' },
  { id:'local', name:'로컬', english:'Local', description:'한 화면에서 두 사람이 번갈아 두세요', hint:'Take turns on the same screen', icon:Users, art:civilizationMedia.korea?.background },
  { id:'campaign', name:'캠페인', english:'Campaign', description:'준비 중', hint:'Coming soon', icon:ScrollText, art:civilizationMedia.aztec?.background },
] as const;

const scenes = civilizations.filter(c => civilizationMedia[c.id]?.background);
type Page = 'main' | 'play' | 'civilization-detail' | 'civilizations' | 'social' | 'profile' | 'settings' | 'campaign';
const history: Partial<Record<Civilization, {ko:string;en:string;source:string}>> = {
  sengoku: {ko:'전국시대의 이치조다니는 아사쿠라 가문의 거점이었습니다. 무사 저택과 상공업자의 마을, 산성을 함께 갖춘 도시였으며 1573년 파괴되었습니다. 배경은 이 시대의 산간 거주지를 참고한 창작 풍경입니다.',en:'In the Sengoku period, the Asakura clan ruled from Ichijōdani, a town of warrior residences, workshops and shops beneath a mountain fortress. It was destroyed in 1573. This scene imagines a mountain settlement of that era.',source:'https://asakura-museum.pref.fukui.lg.jp/en/'},
  edo: {ko:'에도의 상업과 생활은 수로와 밀접하게 연결되어 있었습니다. 에도 후기 거리 복원에는 운하와 상점, 흰 벽의 토장 창고가 함께 나타납니다. 배경은 이런 상업지구를 참고했습니다.',en:'Waterways shaped trade and daily life in Edo. The canals, shops and white plaster storehouses in this scene draw on reconstructions of the city’s commercial districts in the late Edo period.',source:'https://www.kcf.or.jp/fukagawa/josetsu/'},
  ming: {ko:'명나라 강남에서는 문인들의 정원 문화가 발달했습니다. 1509년 조성된 졸정원처럼 물·돌·식물·건축을 엮어 자연을 축소해 담았습니다. 배경은 당시 정원 문화를 재해석했습니다.',en:'Scholars in the Jiangnan region of Ming China cultivated the art of garden design. The Humble Administrator’s Garden, begun in 1509, combines water, rocks, plants and buildings to recreate a landscape in miniature. This scene reimagines that tradition.',source:'https://whc.unesco.org/en/list/813/'},
  goryeo: {ko:'고려의 불교 건축을 이해하는 중요한 사례인 부석사 무량수전은 주심포와 배흘림기둥으로 알려져 있습니다. 1376년 중수설과 11세기 중창설이 함께 전해집니다. 배경은 고려 산사의 건축을 참고한 창작 풍경입니다.',en:'Muryangsujeon Hall at Buseoksa is a landmark of Goryeo Buddhist architecture. Brackets rest directly on columns that swell gently in the middle. Scholars have discussed a rebuilding in the 11th century and repairs in 1376. This scene takes inspiration from Goryeo mountain temples.',source:'https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_20&levelId=kc_r200327'},
};

export default function HomeScreen({onPlay,onResume,canResume,draft,draftCivilization,initialPage='main'}:{initialPage?:'main'|'play';draftCivilization?:Civilization|null;draft?:ReactNode;onPlay:(settings:MatchSettings)=>void;onResume:()=>void;canResume:boolean}) {
  const locale=useLocale(); const text=(ko:string,en:string)=>locale==='ko'?ko:localize(en);
  const [page,setPage]=useState<Page>(initialPage);
  const developerMode=useDeveloperMode();
  const [progressFilter,setProgressFilter]=useState({...defaultProgressFilter});
  const [archiveSearch,setArchiveSearch]=useState('');
  const archiveCandidates=useMemo(()=>filterCivilizations(archiveSearch),[archiveSearch,locale]);
  const archiveVisible=useMemo(()=>archiveCandidates.filter(c=>!developerMode||matchesProgress(civilizationProgress(c.id),progressFilter)),[archiveCandidates,developerMode,progressFilter]);
  const [scene,setScene]=useState(()=>Math.max(0,scenes.findIndex(c=>c.id==='greece'))); const [cycling,setCycling]=useState(()=>{try{const saved=localStorage.getItem('civilization-chess.home-cycle');if(saved!==null)return saved==='true';}catch{}return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;});
  const [selected,setSelected]=useState<Civilization>('greece');
  const {active: practicing} = useContext(PracticeContext);
  const [demoSkill,setDemoSkill]=useState<Skill|null>(null);
  const demoRef=useRef<HTMLDivElement>(null);
  const archiveRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(page!=='civilizations'||!archiveRef.current)return;
    archiveRef.current.scrollTop=0;
    const cards=Array.from(archiveRef.current.children) as HTMLElement[];
    const observer=new IntersectionObserver(entries=>{
      const visible=new Set(entries.filter(entry=>entry.isIntersecting).map(entry=>entry.target));
      cards.filter(card=>visible.has(card)).forEach((card,index)=>{
        card.style.animationDelay=`${Math.min(index,8)*28}ms`;
        card.dataset.entered='true';
        observer.unobserve(card);
      });
    },{threshold:.1});
    cards.forEach(card=>observer.observe(card));
    return()=>observer.disconnect();
  },[page,locale,progressFilter,archiveSearch,developerMode]);
  useEffect(()=>{if(demoSkill){demoRef.current?.focus({preventScroll:true});demoRef.current?.scrollIntoView({block:'start',behavior:'instant'});}},[demoSkill]);
  const [tab,setTab]=useState<CivilizationDetailTab>('intro');
  const [detailTransition,setDetailTransition]=useState<{tab?:CivilizationDetailTab;page?:Page}|null>(null);
  useEffect(()=>{
    if(!detailTransition)return;
    const timer=window.setTimeout(()=>{
      if(detailTransition.tab)setTab(detailTransition.tab);
      if(detailTransition.page){setPage(detailTransition.page);window.scrollTo(0,0);}
      setDetailTransition(null);
    },window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:320);
    return()=>window.clearTimeout(timer);
  },[detailTransition]);
  function leaveDetail(){setDetailTransition(current=>current??{page:'civilizations'});}
  function changeDetailTab(next:CivilizationDetailTab){if(next!==tab)setDetailTransition(current=>current??{tab:next});}
  useEffect(()=>{setDemoSkill(null);},[selected,page,tab]);
  const [aiOptions,setAiOptions]=useState(false);
  const [aiSettings,setAiSettings]=useState<MatchSettings>({...defaultSettings});
  const [preferences,setPreferences]=useState(()=>{try{return parseMediaPreferences(localStorage.getItem(MEDIA_SETTINGS_KEY));}catch{return parseMediaPreferences(null);}});
  const [saveError,setSaveError]=useState(false);
  const menuMusic=useBackgroundMusic('/media/home/bgm-loop-v1.mp3',preferences.music && !practicing,preferences.volume);
  const musicRetry=useRef(menuMusic.retry);
  musicRetry.current=menuMusic.retry;
  useEffect(()=>{
    if(menuMusic.status!=='blocked')return;
    const unlock=()=>musicRetry.current();
    document.addEventListener('pointerup',unlock);
    document.addEventListener('keydown',unlock);
    return()=>{document.removeEventListener('pointerup',unlock);document.removeEventListener('keydown',unlock);};
  },[menuMusic.status]);
  useEffect(()=>{try{localStorage.setItem('civilization-chess.home-cycle',String(cycling));}catch{setSaveError(true);}},[cycling]);
  useEffect(()=>{if(scenes.length<2||draft||!cycling||(page==='civilizations'||page==='civilization-detail'))return;const timer=setInterval(()=>setScene(v=>(v+1)%scenes.length),10000);return()=>clearInterval(timer);},[cycling,page,draft]);
  useEffect(()=>{const listener=(e:KeyboardEvent)=>{if(e.key==='Escape'){if(draft || practicing || document.querySelector('dialog[open]'))return;if(aiOptions)setAiOptions(false);else if(demoSkill)setDemoSkill(null);else if(page==='civilization-detail')leaveDetail();else setPage('main');}};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener);},[page,demoSkill,draft,practicing,aiOptions]);
  const drafting=!!draft;
  const wasDrafting=useRef(drafting);
  useEffect(()=>{if(drafting)window.scrollTo(0,0);else if(wasDrafting.current)setPage('play');wasDrafting.current=drafting;},[drafting]);
  const displayScene=draft&&draftCivilization?scenes.findIndex(c=>c.id===draftCivilization):scene;
  const background=scenes[displayScene];
  const menus:[Page,string,string][]=[['play','플레이하기','PLAY'],['civilizations','문명','CIVILIZATIONS'],['social','소셜','SOCIAL'],['profile','프로필','PROFILE'],['settings','설정','SETTINGS']];
  function choose(id:Civilization){setSelected(id);setTab('intro');setPage('civilization-detail');window.scrollTo(0,0);const index=scenes.findIndex(c=>c.id===id);if(index>=0)setScene(index);}
  function save(next:typeof preferences){setPreferences(next);try{localStorage.setItem(MEDIA_SETTINGS_KEY,JSON.stringify(next));setSaveError(false);}catch{setSaveError(true);}}
  const [pendingMatch,setPendingMatch]=useState<MatchSettings|null>(null);
  const [rules,setRules]=useState(standard);
  function start(mode:MatchSettings['mode']){setAiOptions(mode==='ai');window.scrollTo(0,0);if(mode==='local')setPendingMatch({...defaultSettings,mode});else if(mode!=='ai')onPlay({...defaultSettings,mode});}
  const mainMenu = !draft && !pendingMatch && !aiOptions && page==='main';
  return <main className={`home-screen ${mainMenu?'is-main-menu':''} ${draft?'is-drafting':''} ${page==='settings'?'is-settings-page':''} ${page==='profile'||page==='social'?'is-community-page':''} ${detailTransition?'is-detail-leaving':''} ${page==='civilization-detail'?'is-reading-civilization':''}`}>
    <div className="home-scenery" aria-hidden="true">
      {page==='civilization-detail' && !civilizationMedia[selected]?.background && <div className="detail-horizon"/>}{scenes.map((c,index)=><div key={c.id} className={`home-scene ${index===displayScene?'visible':''}`}><SceneImage className="home-scene-art" src={civilizationMedia[c.id]!.background!} visible={index===displayScene}/></div>)}</div>
    <div className="home-shade"/>
    {mainMenu && <header className="home-header"><a className="home-brand" href="/" aria-label={t('문명체스 홈')}><Crown/><span>{t('문명체스')}<small>{localize("CIVILIZATION CHESS")}</small></span></a><div className="home-display-tools"><button className="profile-link" onClick={()=>setPage('profile')}><ProfilePhoto/><bdi>{browserName()||text('플레이어','Player')}</bdi></button><LanguageSwitch/><FullscreenButton/></div></header>}
    {draft ? <div className="home-content home-content-play home-draft-stage">{draft}</div> : pendingMatch ? <section className="ai-arena rules-arena" data-mode={pendingMatch.mode} aria-labelledby="rules-title">
      <div className="ai-heading">
        <button onClick={()=>setPendingMatch(null)}><ArrowLeft/>{text('이전','Back')}</button>
        <h1 id="rules-title"><small>{localize("MATCH RULES")}</small>{text('대전 규칙','Match rules')}</h1>
      </div>
      <RuleOptions arena value={rules} onChange={setRules}/>
      <div className="ai-actions">
        <div className="rule-summary" aria-live="polite">
          <strong>{pendingMatch.mode==='spectate'?'AI vs AI':pendingMatch.mode==='ai'?text('AI 대전','Versus AI'):text('로컬 대전','Local match')}</strong>
          <span>{rules.minutes?rules.minutes+text('분',' min')+' + '+rules.increment+text('초','s'):text('무제한','Unlimited')}</span>
          {rules.draft==='ban'?<BanOptions value={rules} onChange={setRules}/>:<span>{rules.draft==='random'?text('전체 랜덤','Random'):text('자유 선택','Standard')}</span>}
        </div>
        <button className="ai-next" onClick={()=>onPlay({...pendingMatch,rules})}>{text('대전 준비','Continue')}<ArrowRight/></button>
      </div>
    </section> : aiOptions ? (
      <AiBattleMenu settings={aiSettings} onChange={setAiSettings} onBack={()=>setAiOptions(false)} onPlay={()=>setPendingMatch(aiSettings)}/>
    ) : <div className={`home-content ${page==='main'?'home-content-main':page==='play'||page==='campaign'?'home-content-play':page==='civilizations'||page==='civilization-detail'?'home-content-archive':''}`}>
      <nav hidden={page==='play'||page==='civilizations'||page==='civilization-detail'} className="home-nav" aria-label={text('메인 메뉴','Main menu')}><span className="home-eyebrow">{localize("WRITE YOUR HISTORY")}</span>
        {menus.map(([id,ko,en],index)=><button key={id} className={`${page===id?'active':''} ${index===0?'home-play':''}`} onClick={()=>setPage(id)} aria-current={page===id?'page':undefined}><span>{text(ko,en)}</span><ArrowRight/></button>)}
        {canResume&&<button className="home-resume" onClick={onResume}>{text('이어서 플레이','RESUME')}<Play size={16}/></button>}
      </nav>
      {page!=='main'&&<section data-page={page} className={`home-panel ${page==='play'||page==='campaign'?'home-play-stage':page==='civilizations'||page==='civilization-detail'?'home-archive-stage':''}`} aria-label={text('메뉴 내용','Menu content')} key={page}>
        <button className="home-back" onClick={()=>demoSkill?setDemoSkill(null):page==='civilization-detail'?leaveDetail():setPage('main')}><ArrowLeft size={16}/>{demoSkill?text('시연 닫기','Close demonstration'):page==='civilization-detail'?text('문명 목록으로','All civilizations'):text('처음으로','Back')}</button>
        {page==='play'&&<>
          <div className="battle-heading">
            <span className="home-eyebrow">{localize("CHOOSE YOUR BATTLE")}</span>
            <h1>{text('플레이하기','Play')}</h1>
          </div>
          <div className="home-modes">
            {battleModes.map(({id,name,english,description,hint,icon:Icon,art}) =>
              <button key={id} className={'home-mode-card mode-'+id}
                onClick={()=>id==='campaign'?setPage('campaign'):start(id)}>
                {art && <img className="mode-art" alt="" src={art} draggable={false}/>}
                <span className="mode-crest" aria-hidden="true"><Icon/></span>
                <strong>{text(name,english)}</strong>
                <span className="mode-caption">{text(description,hint)}</span>
                <span className="mode-rule" aria-hidden="true">{id==='campaign'?<LockKeyhole/>:<ArrowRight/>}</span>
              </button>)}
          </div>
        </>}
        {page==='civilizations'&&<><header className="battle-heading"><span className="home-eyebrow">{localize("CIVILIZATION ARCHIVE")}</span><h1>{text('문명','Civilizations')}</h1></header><div className="civilization-tools"><div className="archive-search-row"><input type="search" aria-label={text('문명 검색','Search civilizations')} placeholder={text('문명 이름 검색','Search civilizations')} value={archiveSearch} onChange={e=>setArchiveSearch(e.target.value)}/><span role="status">{archiveVisible.length} / {civilizations.length}</span></div><DeveloperModeToggle/></div>{developerMode&&<><ProgressFilters value={progressFilter} onChange={setProgressFilter} ids={archiveCandidates.map(c=>c.id)}/><ProgressLegend/></>}{archiveVisible.length===0&&<p role="status">{text('조건에 맞는 문명이 없어요. 필터나 검색어를 바꿔보세요.','No matching civilizations. Change the filters or search.')}</p>}
          <div ref={archiveRef} className="home-emblem-grid" data-gallery={!developerMode}>
            {archiveVisible.map(c=>{
              const art=civilizationMedia[c.id]?.background;
              return <button key={c.id}
                className={developerMode?'civ-progress-card':'civ-player-card theme-'+civilizationAppearance[c.id]}
                data-region={c.region}
                style={developerMode?{'--progress-color':progressStages[progressStage(civilizationProgress(c.id))].color} as CSSProperties:undefined}
                onClick={()=>choose(c.id)} aria-label={text(c.name+' 상세 보기','Explore '+t(c.name))}>
                {!developerMode && (art
                  ? <img className="mode-art" loading="lazy" alt="" draggable={false} src={art}/>
                  : <span className="gallery-horizon" aria-hidden="true"/>)}
                <span className="home-emblem">{hasCivilizationIcon(c.id)
                  ? <CivilizationIcon civilization={c.id} size={developerMode?76:112}/>
                  : <span className="home-emblem-placeholder" aria-hidden="true">{t(c.name).slice(0,1)}</span>}</span>
                <strong>{t(c.name)}</strong>
                <small>{locale==='en' && !developerMode ? c.name : c.english}</small>
                {developerMode&&<CivilizationProgress civilization={c.id} compact/>}
              </button>;
            })}
          </div></>}
        {page==='civilization-detail'&&<div ref={demoRef} tabIndex={-1}><CivilizationDetail key={`${selected}-${tab}`} civilization={selected} developerMode={developerMode} tab={tab} onTab={changeDetailTab} demo={demoSkill} onDemo={setDemoSkill} history={history[selected]}/></div>}
        {page==='settings'&&<SettingsPage preferences={preferences} onChange={save} cycling={cycling} onCycling={setCycling} sceneCount={scenes.length} saveError={saveError}/>}
        {page==='profile'&&<ProfilePage canResume={canResume} onResume={onResume} onPlay={()=>setPage('play')}/>}
        {page==='social'&&<SocialPage onOnline={()=>{setPage('play');start('online');}}/>}
        {page==='campaign'&&<div className="home-coming campaign-stage"><span className="home-eyebrow">{localize("COMING SOON")}</span><h1>{text('캠페인','Campaign')}</h1><p>{text('새로운 이야기를 준비하고 있습니다.','A new chapter is on its way.')}</p><button onClick={()=>setPage('play')}>{text('플레이하기','Play')}<ArrowRight size={18}/></button></div>}
      </section>}
    </div>}
    {page==='main'&&!draft&&scenes.length>0&&<div className="home-scene-controls"><div><small>{localize("THE WORLD OF")}</small><strong>{t(background?.name??civilizations.find(c=>c.id===draftCivilization)?.name??'문명체스')}</strong></div><button aria-label={text('이전 배경','Previous background')} onClick={()=>setScene(v=>(v+scenes.length-1)%scenes.length)}><ChevronLeft/></button><button aria-label={text(cycling?'배경 자동 전환 멈춤':'배경 자동 전환 시작',cycling?'Pause background rotation':'Start background rotation')} onClick={()=>setCycling(v=>!v)}>{cycling?<Pause size={16}/>:<Play size={16}/>}</button><button aria-label={text('다음 배경','Next background')} onClick={()=>setScene(v=>(v+1)%scenes.length)}><ChevronRight/></button></div>}
    {page==='main'&&!draft&&<div className="home-music-credit"><span>Sogno di Volare · Christopher Tin</span><button onClick={()=>menuMusic.status==='blocked'||menuMusic.status==='error'?menuMusic.retry():save({...preferences,music:!preferences.music})}>{!preferences.music?text('BGM 꺼짐 · 켜기','Music off · Enable'):menuMusic.status==='playing'?text('BGM 켜짐 · 끄기','Music on · Mute'):menuMusic.status==='loading'?text('BGM 불러오는 중','Loading music'):text('BGM 재생','Play music')}</button></div>}
    <div className="home-version">ALPHA 0.3<span>·</span> {text('같은 체스판, 서로 다른 문명의 시작.','One board. Countless histories.')}</div>
  </main>;
}
