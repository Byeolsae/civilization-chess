import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sprout, Tent, Swords, Shield, Crown, Castle, Flame, Sun } from 'lucide-react';
import { useLocale } from './i18n';
import type { Difficulty, MatchSettings } from './matchSettings';
import { isManualSpectatorDraft, aiDifficulty, difficulties, difficultyNames, difficultyEnglish } from './matchSettings';
import { civilizationMedia } from './civilizationMedia';
import './aiBattleMenu.css';

const ranks = {
  settler:  { icon: Sprout, scene: 'greece' },
  easy:     { icon: Tent, scene: 'goryeo' },
  warlord:  { icon: Swords, scene: 'sengoku' },
  normal:   { icon: Shield, scene: 'egypt' },
  king:     { icon: Crown, scene: 'korea' },
  hard:     { icon: Castle, scene: 'rome' },
  immortal: { icon: Flame, scene: 'aztec' },
  deity:    { icon: Sun, scene: 'ming' },
} as const;

function Crest({ rank }: { rank: Difficulty }) {
  const Icon = ranks[rank].icon;
  return <svg className="ai-crest" viewBox="0 0 220 200" fill="currentColor" aria-hidden="true">
    {[-1,1].map(side => <g key={side} transform={`translate(110 0) scale(${side} 1)`}>
      <path d="M-7 178Q106 149 76 48" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      {Array.from({length:8},(_,i)=><g key={i} transform={`translate(0 94) rotate(${-28+i*14}) translate(82 0)`}>
        <path d="M0 0 Q1 -18 15 -26 Q18 -11 0 0 M-1 0 Q-17 -6 -16 -22 Q-4 -18 -1 0"/>
      </g>)}
    </g>)}
    <Icon x={53} y={35} width={114} height={114} strokeWidth={1.7}/>
  </svg>;
}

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
      <button onClick={onBack}><ArrowLeft/>{ko?'대전 모드로':'Game modes'}</button>
      <button className="ai-watch" aria-pressed={watching} onClick={()=>{
        setEditing('w');
        onChange({...settings, mode: watching ? 'ai' : 'spectate', blackDifficulty: settings.blackDifficulty ?? 'hard'});
      }}>{watching ? (ko?'직접 대전':'Play against AI') : (ko?'AI vs AI 관전':'Watch AI vs AI')}</button>
      <h1 id="ai-title">{watching ? 'AI vs AI' : ko?'AI 대전':'Versus AI'}</h1>
    </div>
    <div className="ai-ranks" role="group" aria-label={ko?'난이도':'Difficulty'}>
      {difficulties.map((id,index) => {
        const {scene} = ranks[id];
        const selected = aiDifficulty(settings,editing) === id;
        return <button key={id} className={`ai-rank ai-${id}`} aria-pressed={selected}
          onClick={()=>onChange({...settings,[watching && editing==='b'?'blackDifficulty':'difficulty']:id})}>
          <img className="ai-landscape" src={civilizationMedia[scene]?.background ?? undefined} alt=""/>
          <span className="ai-flag" aria-hidden="true"/>
          <span className="ai-level">0{index+1}</span>
          <Crest rank={id}/>
          <strong>{ko?difficultyNames[id]:difficultyEnglish[id]}</strong>
          <span className="ai-hint" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i} className={i<=index ? 'filled' : ''}/>)}</span>
          <span className="ai-mark" aria-hidden="true">{selected&&<Check/>}</span>
        </button>;
      })}
    </div>
    <div className={watching ? "ai-actions ai-spectator-options" : "ai-actions"}>
      <div className="ai-sides" role="group" aria-label={watching ? (ko?'난이도 설정':'Set difficulty') : ko?'내 진영':'Your side'}>
        <strong>{watching ? (ko?'난이도 설정':'Set difficulty') : ko?'내 진영':'Your side'}</strong>
        {(['w','b'] as const).map(color=><button key={color} aria-pressed={(watching?editing:settings.humanColor)===color}
          onClick={()=>watching ? setEditing(color) : onChange({...settings,humanColor:color})}>
          <img src={`/pieces/classic/${color}K.svg`} alt=""/>
          {watching ? <>{color==='w'?(ko?'백':'White'):(ko?'흑':'Black')} · {names[aiDifficulty(settings,color)]}</> : color==='w'?(ko?'백 · 먼저 두기':'White · First'):(ko?'흑 · 나중에 두기':'Black · Second')}
        </button>)}
      </div>
      {watching && <div className="ai-sides ai-draft-choice" role="group" aria-label={ko?'문명과 스킬':'Civilizations and skills'}>
        <strong>{ko?'문명 · 스킬':'Civilizations & skills'}</strong>
        <button aria-pressed={!manual} onClick={()=>onChange({...settings,spectatorDraft:'auto'})}>{ko?'AI 자동 선택':'Auto pick'}</button>
        <button aria-pressed={manual} onClick={()=>onChange({...settings,spectatorDraft:'manual'})}>{ko?'직접 선택':'Pick both sides'}</button>
      </div>}
      <button className="ai-next" onClick={onPlay}>{watching && !manual ? (ko?'관전 시작':'Start watching') : ko?'문명 선택으로':'Choose civilizations'}<ArrowRight/></button>
    </div>
  </section>;
}
