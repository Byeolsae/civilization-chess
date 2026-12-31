import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { localize, useLocale } from './i18n';
import type { MatchSettings } from './matchSettings';
import { isManualSpectatorDraft, aiDifficulty, difficulties, difficultyNames, difficultyEnglish } from './matchSettings';
import './aiBattleMenu.css';

type Props = {
  settings: MatchSettings;
  onChange: (settings: MatchSettings) => void;
  onBack: () => void;
  onPlay: () => void;
};

export default function AiBattleMenu({settings,onChange,onBack,onPlay}: Props) {
  const ko = useLocale() === 'ko';
  const watching = settings.mode === 'spectate';
  const manual = isManualSpectatorDraft(settings);
  const [editing, setEditing] = useState<'w'|'b'>('w');
  const names = ko ? difficultyNames : difficultyEnglish;
  return <section className="ai-arena" aria-labelledby="ai-title">
    <div className="ai-heading">
      <button onClick={onBack}><ArrowLeft/>{ko?'대전 모드로':localize('Game modes')}</button>
      <button className="ai-watch" aria-pressed={watching} onClick={()=>{
        setEditing('w');
        onChange({...settings, mode: watching ? 'ai' : 'spectate', blackDifficulty: settings.blackDifficulty ?? 'hard'});
      }}>{watching ? (ko?'직접 대전':localize('Play against AI')) : (ko?'AI vs AI 관전':localize('Watch AI vs AI'))}</button>
      <h1 id="ai-title"><small>{localize("CHOOSE DIFFICULTY")}</small>{watching ? 'AI vs AI' : ko?'AI 대전':localize('Versus AI')}</h1>
    </div>
    <div className="ai-ranks" role="group" aria-label={ko?'난이도':localize('Difficulty')}>
      {difficulties.map((id,index) => {
        const selected = aiDifficulty(settings,editing) === id;
        return <button key={id} className={`ai-rank ai-${id}`} aria-pressed={selected}
          onClick={()=>onChange({...settings,[watching && editing==='b'?'blackDifficulty':'difficulty']:id})}>
          <img className="ai-landscape" src={`/media/ai-ranks/${id}.webp`} alt=""/>
          <span className="ai-level">0{index+1}</span>
          <strong>{ko?difficultyNames[id]:localize(difficultyEnglish[id])}</strong>
          <span className="ai-hint" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i} className={i<=index ? 'filled' : ''}/>)}</span>
          <span className="ai-mark" aria-hidden="true">{selected&&<Check/>}</span>
        </button>;
      })}
    </div>
    <div className={watching ? "ai-actions ai-spectator-options" : "ai-actions"}>
      <div className="ai-sides" role="group" aria-label={watching ? (ko?'난이도 설정':localize('Set difficulty')) : ko?'내 진영':localize('Your side')}>
        <strong>{watching ? (ko?'난이도 설정':localize('Set difficulty')) : ko?'내 진영':localize('Your side')}</strong>
        {(['w','b'] as const).map(color=><button key={color} aria-pressed={(watching?editing:settings.humanColor)===color}
          onClick={()=>watching ? setEditing(color) : onChange({...settings,humanColor:color})}>
          <img src={`/pieces/classic/${color}K.svg`} alt=""/>
          {watching ? <>{color==='w'?(ko?'백':localize('White')):(ko?'흑':localize('Black'))} · {localize(names[aiDifficulty(settings,color)])}</> : color==='w'?(ko?'백 · 먼저 두기':localize('White · First')):(ko?'흑 · 나중에 두기':localize('Black · Second'))}
        </button>)}
      </div>
      {watching && <div className="ai-sides ai-draft-choice" role="group" aria-label={ko?'문명과 스킬':localize('Civilizations and skills')}>
        <strong>{ko?'문명 · 스킬':localize('Civilizations & skills')}</strong>
        <button aria-pressed={!manual} onClick={()=>onChange({...settings,spectatorDraft:'auto'})}>{ko?'AI 자동 선택':localize('Auto pick')}</button>
        <button aria-pressed={manual} onClick={()=>onChange({...settings,spectatorDraft:'manual'})}>{ko?'직접 선택':localize('Pick both sides')}</button>
      </div>}
      <button className="ai-next" onClick={onPlay}>{watching && !manual ? (ko?'관전 시작':localize('Start watching')) : ko?'문명 선택으로':localize('Choose civilizations')}<ArrowRight/></button>
    </div>
  </section>;
}
