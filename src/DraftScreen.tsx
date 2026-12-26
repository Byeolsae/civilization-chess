import { bannedForPick, playable, randomDraft, type Rules } from './matchRules';
import {draftCivilizations,isDraftCivilization} from './draftRoster';
import VersusScene from './VersusScene';
import SkillSymbol from './SkillSymbol';
import { translateUi, useLocale } from './i18n';
import SkillDemo from './LazySkillDemo';
import { chooseAiDraftPick } from './civilizationReadiness';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import Piece from './Piece';
import { specialPieceTypes } from './specialPieces';
import { aiDifficulty, isAiSide, isManualSpectatorDraft, difficultyNames, difficultyEnglish, type MatchSettings } from './matchSettings';
import { civilizationAppearance } from './civilizations';
import CivilizationPicker, { DraftCivilizationCard } from './CivilizationPicker';
import { ArrowLeft, Check, ChevronRight, Sparkles, Swords } from 'lucide-react';
import { civilizations, colorNames, type Civilization, type Players } from './game';
import { categories, completeDraft, confirmPick, DRAFT_KEY, draftSteps, previousPick, previousHumanPick, optionsAt, restoreDraft, skills, type Loadouts, type Skill } from './draft';

export function LoadoutList({ players, loadouts }: { players: Players; loadouts: Loadouts | null }) {
  if (!loadouts) return <p className="legacy-loadout">{translateUi("이전 버전에서 시작한 대전입니다. 새 대전에서 스킬을 선택할 수 있어요.")}</p>;
  return <div className="loadout-list">{translateUi((['w', 'b'] as Color[]).map(color => <section key={color}>
    <h4><span className={`side-dot ${color}`} />{translateUi(colorNames[color])} · {translateUi(civilizations.find(c => c.id === players[color])?.name)}</h4>
    {translateUi(categories.map(category => {
      const skill = skills[players[color]][category.id].find(s => s.id === loadouts[color][category.id]);
      return <div className="loadout-line" key={category.id}><span>{translateUi(category.name)}</span><strong title={translateUi(skill ? `${skill.description} ${skill.detail}` : '추후 추가됩니다. 현재는 기본 체스 규칙으로 진행합니다.')}>{translateUi(skill?.name ?? '준비 중')}</strong></div>;
    }))}
  </section>))}</div>;
}

type DraftProps = { onBackgroundChange?:(civilization:Civilization|null)=>void; initialPicks?:string[]; network?: {rules?:Rules;bans?:string[];onBan:(id:string)=>Promise<boolean>;picks:string[];color:Color;busy:boolean;connected:boolean;onPick:(choice:string)=>Promise<boolean>}; settings: MatchSettings; onSettings: () => void; onStart: (players: Players, loadouts: Loadouts) => void };
export default function Draft(props:DraftProps){
  const {network,settings,initialPicks}=props;
  const mode=(network?.rules??settings.rules)?.draft;
  const ko=useLocale()==='ko';
  const [local,setLocal]=useState<string[]>(()=>{
    try{
      const data=JSON.parse(localStorage.getItem(DRAFT_KEY+'.bans')??'[]');
      if(Array.isArray(data)&&data.length<=2&&data.every(isDraftCivilization))return data;
    }catch{}
    return [];
  });
  const bans=network?.bans??local;
  const color=bans.length?'b':'w';
  const banning=mode==='ban'&&!initialPicks&&bans.length<2;
  const ai=!isManualSpectatorDraft(settings)&&isAiSide(settings,color);
  function ban(id:string){
    if(network){void network.onBan(id);return;}
    const next=[...bans,id];
    setLocal(next);
    try{localStorage.setItem(DRAFT_KEY+'.bans',JSON.stringify(next));}catch{}
  }
  useEffect(()=>{
    if(!banning||!ai)return;
    const timer=setTimeout(()=>ban(playable[Math.floor(Math.random()*playable.length)]),650);
    return ()=>clearTimeout(timer);
  },[banning,ai,color]);
  if(!banning)return <PickStage {...props} bans={mode==='ban'?bans:[]} random={mode==='random'&&!initialPicks}/>;
  const waiting=ai||!!network&&(network.busy||!network.connected||network.color!==color);
  return <section className="rule-stage ban-stage">
    <span className="home-eyebrow">BAN · 0{bans.length+1} / 02</span>
    <h1>{translateUi(colorNames[color])} · {ko?'상대 문명 금지':'Ban a civilization'}</h1>
    <p>{waiting?(ko?'상대가 선택 중입니다.':'Waiting for opponent…'):(ko?'선택한 문명은 상대만 사용할 수 없습니다.':'Only the opponent loses access to your choice.')}</p>
    <div>{draftCivilizations.map(c=><button key={c.id} disabled={waiting} onClick={()=>ban(c.id)}>{translateUi(c.name)}{bans[0]===c.id?' ×':''}</button>)}</div>
    <button className="secondary-button" onClick={props.onSettings}>{ko?'돌아가기':'Back'}</button>
  </section>;
}

function PickStage({bans,random,onStart,settings,onSettings,network,initialPicks,onBackgroundChange}:DraftProps & {bans:string[];random:boolean}) {
  const [localPicks, setPicks] = useState<string[]>(() => { if(initialPicks)return [...initialPicks]; try { const saved=restoreDraft(localStorage.getItem(DRAFT_KEY)); if(saved.length)return saved; } catch {} return random&&!network?randomDraft():[]; });
  const sourcePicks = network?.picks ?? localPicks;
  const sourceKey = JSON.stringify(sourcePicks);
  const [picks, setDisplayedPicks] = useState(sourcePicks);
  const displayedKey = useRef(sourceKey);
  const [transition, setTransition] = useState<'idle' | 'exit' | 'enter'>('idle');
  const transitioning = transition !== 'idle' || JSON.stringify(picks) !== sourceKey;

  // Keep the outgoing scene alive until it fades, including remotely confirmed picks.
  useEffect(() => {
    if (sourceKey === displayedKey.current) { setTransition('idle'); return; }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTransition('exit');
    let enterTimer: number | undefined;
    const exitTimer = window.setTimeout(() => {
      displayedKey.current = sourceKey;
      setDisplayedPicks(JSON.parse(sourceKey) as string[]);
      setChoice(null);
      setPreview(null);
      setLocking(false);
      setTransition('enter');
      enterTimer = window.setTimeout(() => setTransition('idle'), reduced ? 0 : 320);
    }, reduced ? 0 : 180);
    return () => { window.clearTimeout(exitTimer); window.clearTimeout(enterTimer); };
  }, [sourceKey]);
  const ko = useLocale() === 'ko';
  const [hovered, setHovered] = useState<Skill | null>(null);
  const [preview, setPreview] = useState<Skill | null>(null);
  const closePreview = useCallback(() => { setHovered(null); setPreview(null); }, []);
  useEffect(closePreview, [picks.length, closePreview]);
  const [choice, setChoice] = useState<string | null>(null);
  const [locking, setLocking] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const theaterRef = useRef<HTMLDivElement>(null);
  const step = draftSteps[picks.length];
  const banned=bannedForPick(bans,picks.length);
  const complete = completeDraft(picks);
  const manual = isManualSpectatorDraft(settings);
  const aiTurn = !manual && !!step && isAiSide(settings, step.color);
  const watching = settings.mode === 'spectate';
  const difficulty = aiDifficulty(settings,step?.color ?? 'w');
  const onlineWaiting = !!network && (!network.connected || network.busy || step?.color !== network.color);
  const previous = random || network || (watching && !manual) ? null : settings.mode === 'ai' ? previousHumanPick(picks, settings.humanColor) : picks.length ? previousPick(picks) : null;
  const category = categories.find(c => c.id === step?.category);
  const civilization = step && step.category !== 'civilization' ? picks[step.color === 'w' ? 0 : 1] as Civilization : null;
  const currentCards = civilization && category ? skills[civilization][category.id] : null;
  const selectedSkill = currentCards?.find(card => card.id === choice);
  const blocked = locking || transitioning || aiTurn || onlineWaiting;
  useEffect(() => {
    if (!hovered || blocked) return;
    const timer = window.setTimeout(() => setPreview(hovered), 800);
    return () => window.clearTimeout(timer);
  }, [hovered, blocked]);
  const stageIndex = !step ? 4 : step.category === 'civilization' ? 0 : categories.findIndex(c => c.id === step.category) + 1;
  const backgroundCivilization = complete ? picks[1] as Civilization : step?.category==='civilization' ? civilizations.find(c=>c.id===choice)?.id ?? civilizations.find(c=>c.id===picks[picks.length-1])?.id ?? null : civilization;
  useEffect(()=>{onBackgroundChange?.(backgroundCivilization);},[backgroundCivilization,onBackgroundChange]);

  useEffect(() => {
    try { if (!network) localStorage.setItem(DRAFT_KEY, sourceKey); setSaveFailed(false); }
    catch { setSaveFailed(true); }
  }, [sourceKey, !!network]);
  useEffect(() => { titleRef.current?.focus({ preventScroll: true }); }, [picks]);

  useEffect(() => {
    if (!locking || !choice || choice===banned) return;
    const timer = window.setTimeout(async () => {
      if (network) {
        try {
          if (!await network.onPick(choice)) setLocking(false);
        } catch { setLocking(false); }
      } else setPicks(previous => confirmPick(previous, choice));
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
    return () => window.clearTimeout(timer);
  }, [locking, choice]);

  useEffect(() => {
    if (!aiTurn || locking || transitioning) return;
    const timer = window.setTimeout(() => {
      const options = optionsAt(picks);
      if (!options.length) return;
      setChoice(chooseAiDraftPick(picks, Math.random, difficulty,banned) ?? null);
      setLocking(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [aiTurn, picks, locking, transitioning, difficulty]);

  function startMatch() {
    if (!complete) return;
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    onStart(complete.players, complete.loadouts);
  }
  useEffect(() => {
    if (!watching || manual || transitioning || !complete) return;
    const timer = window.setTimeout(startMatch, 1800);
    return () => window.clearTimeout(timer);
  }, [watching, manual, transitioning, picks]);

  function back() {
    if (!previous || locking || transitioning || aiTurn || onlineWaiting) return;
    setPicks(previous);
  }

  const backDisabled = !!previous && (locking || transitioning || aiTurn || onlineWaiting);
  const backLabel = network ? '방 나가기' : previous ? '이전 선택' : '플레이 메뉴로';
  const navigateBack = () => previous ? back() : onSettings();

  if (complete) return <VersusScene players={complete.players} loadouts={complete.loadouts}>
      <button className="draft-back" onClick={navigateBack} disabled={backDisabled}><ArrowLeft size={16}/>{translateUi(backLabel)}</button>
      <button className="primary-button" disabled={transitioning} onClick={startMatch}>{translateUi('체스 대전 시작')}<Swords size={18}/></button>
    </VersusScene>;

  return <section className={`draft-screen draft-selection-room draft-transition-${transition} ${step?.category==='civilization'?'is-civilization-picking':category?'is-passive-picking':''} ${civilization ? `theme-${civilizationAppearance[civilization]}` : 'theme-neutral'}`} aria-label={translateUi("대전 준비")}>
    <header className="draft-pick-header">
      <button className="draft-navigation-back" onClick={navigateBack} disabled={backDisabled} aria-label={translateUi(backLabel)}><ArrowLeft size={18}/><span>{translateUi('뒤로가기')}</span></button>
      <span className="draft-pick-mode" title={translateUi(watching ? 'AI vs AI' : network ? `온라인 PvP · 나 ${colorNames[network.color]}` : settings.mode === 'ai' ? `AI 대전 · ${(ko ? difficultyNames : difficultyEnglish)[settings.difficulty]} · 나 ${colorNames[settings.humanColor]}` : '로컬 2인 대전')}>{translateUi(watching?'AI vs AI':network?'온라인 PvP':settings.mode==='ai'?'AI 대전':'로컬 2인 대전')}</span>
      <nav className="draft-pick-steps" aria-label={translateUi('선택 진행 상황')}>{['문명','패시브','액티브','기물 스킬'].map((name,index)=><span key={name} aria-current={stageIndex===index?'step':undefined} className={stageIndex===index?'current':''}>{translateUi(name)}{index<3&&<ChevronRight size={12}/>}</span>)}</nav>
      <h1 className="draft-pick-status" key={`title-${picks.length}`} ref={titleRef} tabIndex={-1} aria-live="polite"><small className="draft-pick-mobile-step">{stageIndex+1}/4 · </small>{translateUi(colorNames[step.color])} · {translateUi(category?.name??'문명')} <span>{translateUi(onlineWaiting?'상대 선택 대기':aiTurn?'AI 선택 중':'선택')}</span></h1>
      {previous&&<button className="draft-pick-menu" onClick={onSettings} aria-label={translateUi('플레이 메뉴로')}>{translateUi('플레이 메뉴로')}</button>}
    </header>
    <div ref={theaterRef} className={`draft-theater ${category?'theater-skills':'theater-civilizations'}`}>
      <div className="theater-card theater-white"><DraftCivilizationCard side="w" color={step?.color??'w'} choice={category?null:choice} picks={picks} settings={settings} skillStage={category?.id??false}/></div>
      {!category && <span className="draft-versus" aria-hidden="true">VS</span>}
      <div className="theater-center">
        {category&&civilization&&currentCards?<div className="passive-pick-center" key={category.id}>
          <div className="passive-symbol-options" role="group" aria-label={translateUi(`${colorNames[step.color]} ${category.name} 선택`)}>
            {currentCards.map(skill=><button key={skill.id} className={`passive-symbol-option ${choice===skill.id?'is-selected':''}`} aria-pressed={choice===skill.id} aria-label={translateUi(`${skill.name} 선택`)} disabled={blocked}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(skill); }}
              onPointerLeave={() => setHovered(null)}
              onPointerCancel={() => setHovered(null)}
              onClick={() => {
                setChoice(skill.id);
                if (preview?.id !== skill.id) setPreview(null);
              }}>
              <span className="passive-option-symbol">{specialPieceTypes[skill.id]?<Piece type={specialPieceTypes[skill.id]} color={step.color} civilization={civilization} skill={skill.id}/>:<SkillSymbol skill={skill}/>}</span><strong>{translateUi(skill.name)}</strong><span className="draft-card-description">{translateUi(skill.description)}</span><span className="passive-choice-indicator">{choice===skill.id?<Check size={14}/>:null}{translateUi(choice===skill.id?'선택됨':'선택')}</span>
            </button>)}
          </div>
          <div className="skill-preview-slot passive-demo-slot">{preview?<SkillDemo compact key={`${picks.length}-${preview.id}`} skill={preview} civilization={civilization} color={step.color} onClose={closePreview}/>:<div className="draft-skill-info">
            <Sparkles size={32}/>
            <strong>{selectedSkill ? translateUi(selectedSkill.name) : translateUi(category.name)}</strong>
            <p>{translateUi(selectedSkill?.detail || category.description)}</p>
            {selectedSkill && <button type="button" disabled={blocked} onClick={() => setPreview(selectedSkill)}>{translateUi('시연 보기')}</button>}
            <small>{ko ? '카드에 마우스를 잠시 올려두면 시연이 시작됩니다.' : 'Hover over a card to preview the skill.'}</small>
          </div>}</div>
        </div>:<CivilizationPicker banned={banned} rosterOnly key={`civilizations-${picks.length}`} picks={picks} settings={settings} choice={choice} color={step.color} disabled={locking||transitioning||aiTurn||onlineWaiting} onChoose={setChoice}/>}
      </div>
      <div className="theater-card theater-black"><DraftCivilizationCard side="b" color={step?.color??'b'} choice={category?null:choice} picks={picks} settings={settings} skillStage={category?.id??false}/></div>
    </div>
    <div className="draft-controls draft-confirm-controls"><button className="primary-button" disabled={!choice || locking || transitioning || aiTurn || onlineWaiting} onClick={() => setLocking(true)}>{translateUi(onlineWaiting ? '상대 선택 대기' : aiTurn ? 'AI 선택 중' : locking ? '선택 확정 중' : '선택 확정')}{locking && <Check size={18} />}</button></div>
    {translateUi(saveFailed && <p className="storage-warning" role="alert">{translateUi("선택 내용을 저장할 수 없습니다. 새로고침하면 다시 선택해야 합니다.")}</p>)}
  </section>;
}
