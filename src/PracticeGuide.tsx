import { useMemo, useState } from 'react';
import { Check, Crosshair, GraduationCap } from 'lucide-react';
import { localize, useLocale, translateUi } from './i18n';
import { AbilityGame, abilityNames } from './AbilityGame';
import { practicePlan, practiceProgress } from './practicePlan';
import SkillSymbol from './SkillSymbol';
import type { Practice } from './SkillPractice';

export function usePracticeGuide(practice:Practice|undefined, game:unknown, revision:number) {
  const [marked,setMarked] = useState(false);
  const id=practice?.skill.id;
  const plan=useMemo(()=>id ? practicePlan(id) : null,[id]);
  const progress=useMemo(()=>id && game instanceof AbilityGame ? practiceProgress(id,plan,game) : null,[game,id,plan,revision]);
  const action=progress?.action;
  const placement=progress?.placement;
  const skill=action?.skill;
  const piece=!!skill && game instanceof AbilityGame && (game.loadouts[game.turn()].piece===skill || skill==='deploy');
  const squares=placement?.square ? [placement.square] : !action || skill==='hades' || action.kind==='duel' ? []
    : skill==='anubis' ? action.id!.split(',').map(id=>id.slice(2))
    : action.kind==='move' || piece ? [...new Set([action.from,action.to])] : [action.to];
  return {progress,piece,squares,marked,toggle:()=>setMarked(v=>!v)};
}

export default function PracticeGuide({practice,guide,flipped}: {practice:Practice;flipped:boolean;guide:ReturnType<typeof usePracticeGuide>}) {
  const ko=useLocale()==='ko';
  const t=(kr:string,en:string)=>ko?kr:localize(en);
  const {progress,squares,marked,toggle,piece}=guide;
  const action=progress?.action;
  const placement=progress?.placement;
  const skill=action?.skill;
  const done=progress && progress.index===progress.total;
  const cue=!progress ? t('자유 연습','Free practice') : done ? t('시연 순서 완료','Walkthrough complete')
    : placement?.law ? t('군율법 선택','Choose Military Code')
    : placement ? (practice.skill.id==='roads'?t('가로 도로 배치','Place a horizontal road'):t('피라미드 배치','Place the pyramid'))
    : action?.kind==='duel' ? t('결투장 이동','Arena move')
    : skill==='hades' ? t('하데스 · 셋 모두 선택','Hades · select all three')
    : skill==='poseidon' ? (flipped ? t('포세이돈 · 왼쪽','Poseidon · left') : t('포세이돈 · 오른쪽','Poseidon · right'))
    : skill ? translateUi(abilityNames[skill] ?? skill) : t('기물 이동','Move');
  return <section className="practice-guide">
    <div className="practice-identity">
      <div className="practice-emblem"><SkillSymbol skill={practice.skill} civilization={practice.civilization} color="w"/></div>
      <div><small><GraduationCap size={19}/>{t('스킬 연습','Skill practice')}</small>
        <strong>{translateUi(practice.skill.name)}</strong></div>
      {!!squares.length && <button aria-pressed={marked} onClick={toggle}><Crosshair size={19}/>{t('힌트','Hint')}</button>}
    </div>
    <div className="practice-steps" aria-live="polite">
      {progress && !done && <small>{progress.index+1} / {progress.total}</small>}
      {done && <Check size={20}/>}
      {cue}
      {squares.length>0 && <b>{squares.join(skill==='anubis'?' · ':' → ')}</b>}
    </div>
    {progress && <div className="practice-meter" aria-hidden="true">
      {Array.from({length:progress.total},(_,i)=><i key={i} data-state={i<progress.index?'done':i===progress.index?'next':'pending'}/>)}
    </div>}
    <div className="practice-tip">{!progress ? t('한 수 무르기나 초기화로 시연 순서에 돌아갈 수 있어요.','Undo or reset to rejoin the walkthrough.')
      : done ? t('다른 수를 자유롭게 두거나 처음부터 다시 연습하세요.','Keep playing or reset to try again.')
      : marked && skill && piece ? t('기물을 선택하고 기물 스킬 버튼을 누르세요.','Select the piece and press its skill button.')
      : marked && skill && skill!=='vesta-heir' ? t('액티브 버튼을 누르고 대상을 지정하세요.','Press the active skill and select its target.')
      : translateUi(practice.skill.description)}</div>
  </section>;
}
