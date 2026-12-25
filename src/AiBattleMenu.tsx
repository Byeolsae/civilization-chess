import { ArrowLeft, ArrowRight, Check, Sprout, Tent, Swords, Shield, Crown, Castle, Flame, Sun } from 'lucide-react';
import { useLocale } from './i18n';
import type { Difficulty, MatchSettings } from './matchSettings';
import { difficulties, difficultyNames, difficultyEnglish } from './matchSettings';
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
  return <section className="ai-arena" aria-labelledby="ai-title">
    <div className="ai-heading">
      <button onClick={onBack}><ArrowLeft/>{ko?'대전 모드로':'Game modes'}</button>
      <h1 id="ai-title">{ko?'AI 대전':'Versus AI'}</h1>
    </div>
    <div className="ai-ranks" role="group" aria-label={ko?'난이도':'Difficulty'}>
      {difficulties.map((id,index) => {
        const {scene} = ranks[id];
        const selected = settings.difficulty === id;
        return <button key={id} className={`ai-rank ai-${id}`} aria-pressed={selected}
          onClick={()=>onChange({...settings,difficulty:id})}>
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
    <div className="ai-actions">
      <div className="ai-sides" role="group" aria-label={ko?'내 진영':'Your side'}>
        <strong>{ko?'내 진영':'Your side'}</strong>
        {(['w','b'] as const).map(color=><button key={color} aria-pressed={settings.humanColor===color}
          onClick={()=>onChange({...settings,humanColor:color})}>
          <img src={`/pieces/classic/${color}K.svg`} alt=""/>
          {color==='w'?(ko?'백 · 먼저 두기':'White · First'):(ko?'흑 · 나중에 두기':'Black · Second')}
        </button>)}
      </div>
      <button className="ai-next" onClick={onPlay}>{ko?'문명 선택으로':'Choose civilizations'}<ArrowRight/></button>
    </div>
  </section>;
}
