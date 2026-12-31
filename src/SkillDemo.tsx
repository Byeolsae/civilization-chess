import { localize, translateUi, useLocale } from './i18n';
import { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { Gamepad2, X, Play, Pause, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Square } from 'chess.js';
import type { Skill } from './draft';
import type { Civilization } from './civilizations';
import { createSkillScenario, skillScenarioAtStep } from './skillScenarios';
import { PracticeContext } from './SkillPractice';
import SkillDemoBoard from './SkillDemoBoard';
import './skillDemo.css';

// Top-left square and number of visible files in each scripted white-side demo.
// Keep both ends of a move in frame so the camera never races the animation.
const previewFrames: Record<string, [Square, number]> = {
  nile:['c4', 3], pyramid:['c6', 4], sandstorm:['b6', 5],
  set:['c6', 3], osiris:['c4', 3], anubis:['c7', 5],
  mummy:['c6', 4], sphinx:['c6', 4], cleopatra:['b6', 5],
  philosophy:['c6', 4], democracy:['a6', 5], olympics:['c6', 4],
  zeus:['c6', 4], poseidon:['b7', 5],
  sparta:['c6', 4], minotaur:['c6', 4], trojan:['c5', 3],
  roads:['b5', 4], legion:['c5', 3], 'twelve-tables':['c7', 3],
  alesia:['c6', 4], vesta:['b7', 5], pilum:['c6', 4],
  ballista:['c6', 4], praetorian:['c6', 4], gladiator:['b7', 6],
  geobukseon:['b8', 5], haetae:['c7', 5], hwacha:['c8', 6],
};

function previewCamera(id: string) {
  const [corner, size] = previewFrames[id] ?? ['a8', 8];
  // Center the short lateral pawn move between d3 and e3.
  const column = corner.charCodeAt(0) - 97 + (id === 'nile' ? .5 : 0);
  const row = 8 - Number(corner[1]) - (id === 'nile' ? .5 : 0);
  // Sandstorm is shown from the opponent's side.
  const x = id === 'sandstorm' ? 8 - column - size : column;
  const y = id === 'sandstorm' ? 8 - row - size : row;
  return {
    style: { width: 800/size+'%', height: 800/size+'%', left: -100*x/size+'%', top: -100*y/size+'%' },
    overview: `translate(${100*x/8}%, ${100*y/8}%) scale(${size/8})`,
  };
}

export default function SkillDemo({skill,civilization,onClose,compact=false,cardPreview=false}:{cardPreview?:boolean;compact?:boolean;skill:Skill;civilization:Civilization;color:Color;onClose:()=>void}) {
  const title=useId();
  const practice = useContext(PracticeContext);
  const locale=useLocale();
  const [scenario,setScenario]=useState(()=>createSkillScenario(skill.id));
  const [step,setStep]=useState(0);
  const [playing,setPlaying]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [error,setError]=useState(false);
  const cameraRef = useRef<HTMLDivElement>(null);
  const camera = cardPreview && scenario && !scenario.game.state.duel &&
    !(skill.id === 'twelve-tables' && scenario.game.placementOwner()) && previewFrames[skill.id]
    ? previewCamera(skill.id) : null;
  const overview = camera?.overview;
  const zoom = useRef<Animation | null>(null);
  // Start at full board size. Finish at native resolution before measuring piece moves.
  useLayoutEffect(() => {
    if (!playing || !overview || !cameraRef.current) return;
    const animation = cameraRef.current.animate(
      [{ transform: overview }, { transform: 'none' }],
      { delay: 1050, duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' },
    );
    zoom.current = animation;
    return () => { animation.cancel(); zoom.current = null; };
  }, [scenario, overview, playing]);
  const restart=()=>{setScenario(createSkillScenario(skill.id));setStep(0);setError(false);};
  const previous=()=>{
    if(step<=0)return;
    setPlaying(false);
    try {
      setScenario(skillScenarioAtStep(skill.id,step-1));
      setStep(step-1);
      setError(false);
    } catch { setError(true); }
  };
  const next=()=>{
    if(!scenario)return;
    if(step===scenario.steps.length){restart();return;}
    try{scenario.steps[step].run(scenario.game);setStep(step+1);}catch{setError(true);setPlaying(false);}
  };
  useEffect(()=>{
    if(!playing||!scenario||error)return;
    const delay = cardPreview ? (step === 0 ? 1300 : 2200)
      : step===scenario.steps.length ? 6000 : Math.max(3800,(step?scenario.steps[step-1].text:scenario.intro).length*90);
    let timer: number | undefined;
    const schedule = (ms: number) => {
      timer = window.setTimeout(() => { if (!document.hidden) next(); else setPlaying(false); }, ms);
    };
    const animation = zoom.current;
    const afterZoom = () => schedule(350);
    if (animation && animation.playState !== 'finished') animation.addEventListener('finish', afterZoom);
    else schedule(delay);
    return () => {
      animation?.removeEventListener('finish', afterZoom);
      window.clearTimeout(timer);
    };
  },[playing,step,scenario,error,cardPreview]);
  useEffect(()=>{if(cardPreview)return;const escape=(e:KeyboardEvent)=>{if(!practice.active && e.key==='Escape')onClose();};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[onClose,practice.active,cardPreview]);
  // Keep the paused scenario, but remove duplicate board and law controls during practice.
  if (practice.active) return null;
  if (cardPreview) return scenario && !error
    ? <div ref={cameraRef} className="preview-camera" data-skill={skill.id} style={camera?.style}>
        <SkillDemoBoard game={scenario.game} civilization={civilization} storm={skill.id==='sandstorm'} step={step}/>
      </div>
    : <span>{translateUi(skill.subtitle)}</span>;
  return <aside className={`skill-demo ${compact?'skill-demo-compact':''}`} role="region" aria-labelledby={title}>
    <header><div><small>{translateUi(skill.pending?"효과 준비 중":"인게임 시연 · 백 진영 예시")}</small><h3 id={title}>{translateUi(skill.name)}</h3></div><button onClick={onClose} aria-label={translateUi("시연 닫기")}><X size={19}/></button></header>
    {translateUi(scenario?<>
      <div className="demo-visual"><SkillDemoBoard game={scenario.game} civilization={civilization} storm={skill.id==='sandstorm'} step={step}/></div><div className="demo-explanation">
      {!compact && <button className="try-skill" onClick={()=>{setPlaying(false);practice.start({skill,civilization});}}><Gamepad2 size={26}/>{locale==='ko'?'직접 해보기':localize('Try it yourself')}</button>}
      <div className="demo-timeline"><button onClick={()=>setPlaying(p=>!p)} aria-label={translateUi(playing?'시연 일시정지':'시연 재생')}>{translateUi(playing?<Pause size={15}/>:<Play size={15}/>)}</button><button onClick={restart} aria-label={translateUi("시연 처음부터")}><RotateCcw size={15}/></button><button onClick={previous} disabled={step===0} aria-label={locale==='ko'?'이전 장면':localize('Previous scene')} title={locale==='ko'?'이전 장면':localize('Previous scene')}><ChevronLeft size={18}/></button><button onClick={()=>{setPlaying(false);next();}} aria-label={translateUi("다음 장면")}><ChevronRight size={18}/></button><span>{translateUi(step)} / {translateUi(scenario.steps.length)} · {translateUi(playing?'반복 재생':'일시정지')}</span></div>
      <p className="demo-caption" aria-live="polite">{translateUi(error?'시연을 다시 시작해 주세요.':step?scenario.steps[step-1].text:compact?skill.description:scenario.intro)}</p>
      {compact?<details className="demo-details"><summary>{locale==='ko'?'자세히 · 규칙과 시연 순서':localize('Details · rules and walkthrough')}</summary>      <div className="demo-rules"><strong>{translateUi("사용 방법과 효과")}</strong><p>{translateUi(skill.description)}</p><p>{translateUi(skill.detail)}</p></div>
      <ol className="demo-chapters"><li className={step===0?'is-current':''}><span>{translateUi("준비")}</span>{translateUi(scenario.intro)}</li>{translateUi(scenario.steps.map((scene,index)=><li key={index} className={step===index+1?'is-current':''} aria-current={step===index+1?'step':undefined}><span>{translateUi(String(index+1).padStart(2,'0'))}</span>{translateUi(scene.text)}</li>))}</ol></details>:<>      <div className="demo-rules"><strong>{translateUi("사용 방법과 효과")}</strong><p>{translateUi(skill.description)}</p><p>{translateUi(skill.detail)}</p></div>
      <ol className="demo-chapters"><li className={step===0?'is-current':''}><span>{translateUi("준비")}</span>{translateUi(scenario.intro)}</li>{translateUi(scenario.steps.map((scene,index)=><li key={index} className={step===index+1?'is-current':''} aria-current={step===index+1?'step':undefined}><span>{translateUi(String(index+1).padStart(2,'0'))}</span>{translateUi(scene.text)}</li>))}</ol></> }</div>
    </>:<p className="demo-caption">{translateUi("구현 준비 중인 스킬입니다. 현재 대전에는 효과가 적용되지 않습니다.")}</p>)}
    {!skill.pending && <small className="demo-hint">{translateUi("시연 전용 대전 · 실제 선택과 대전에 영향 없음 · Esc로 닫기")}</small>}
  </aside>;
}
