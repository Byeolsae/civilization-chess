import { translateUi, useLocale, localize, moveCount } from './i18n';
import { useEffect, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { ChartNoAxesCombined, Crown, Handshake, Shield, Swords, X } from 'lucide-react';
import CivilizationIcon, { hasCivilizationIcon } from './CivilizationIcon';
import { civilizations } from './civilizations';
import { civilizationMedia } from './civilizationMedia';
import type { Players } from './game';
import { categories, skills, type Loadouts } from './draft';
import SkillSymbol from './SkillSymbol';
import RankResultScene from './RankResultScene';
import type { RankResult } from './rankTransition';
import './victoryScene.css';

function LaurelBranches() {
  const leaves = [[84,112,3],[87,150,-10],[98,185,-22],[116,218,-32],
    [140,248,-43],[170,274,-54],[205,296,-63],[244,313,-71],[284,325,-77]];
  return <svg className="victory-laurel" viewBox="0 0 920 360" aria-hidden="true" fill="currentColor">
    {[false,true].map(mirror=><g key={String(mirror)} transform={mirror?'translate(920 0) scale(-1 1)':undefined}>
      <g className="victory-branch">
        <path d="M84 74C73 239 223 335 384 338" fill="none" stroke="currentColor" strokeWidth="3"/>
        <path d="M84 96Q57 54 88 8Q104 55 84 96"/>
        {leaves.map(([x,y,a])=>
          <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(.87)`}>
            <path d="M-2 0Q-39 -8 -44 -64Q-10 -44 -2 0M3 -1Q3 -41 40 -68Q37 -24 3 -1"/>
            <path opacity=".3" fill="#fff" d="M-2 0L-44 -64Q-10 -44 -2 0M3 -1L40 -68Q37 -24 3 -1"/>
          </g>)}
      </g>
    </g>)}
  </svg>;
}

export default function VictoryScene({ rankResult, notice, winner, players, detail, onNew, onAnalyze, perspective, delay=0, actions, completed, loadouts }: {
  winner: Color | null; players: Players; perspective?: Color; delay?:number; detail: string;
  rankResult?: RankResult; notice?: React.ReactNode; actions: number; completed: number; loadouts: Loadouts | null; onAnalyze?: () => void; onNew: () => void;
}) {
  const ko = useLocale() === 'ko';
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible,setVisible]=useState(false);
  const [dismissed, setDismissed] = useState(false);
  const result = !winner ? 'draw' : perspective && winner !== perspective ? 'defeat' : 'victory';
  const Icon = result==='draw' ? Handshake : result==='defeat' ? Swords : Crown;
  const title = result==='draw' ? (ko?'무승부':localize('Draw')) : result==='defeat' ? (ko?'패배':localize('Defeat')) : (ko?'승리':localize('Victory'));
  const sides = (['w','b'] as const).map(color=>{
    const id = players[color];
    const civ = civilizations.find(c=>c.id===id)!;
    return {color,id,name:translateUi(civ.name),background:civilizationMedia[id]?.background};
  });
  const headline = winner && !perspective ? (ko ? (winner==='w'?'백 승리':'흑 승리') : localize(winner==='w'?'White wins':'Black wins')) : title;
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    const show=()=>{element?.showModal();setVisible(true);};
    const timer=delay && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? setTimeout(show,delay):undefined;
    if(timer===undefined)show();
    return () => { clearTimeout(timer); element?.close(); previous?.focus(); };
  }, [delay]);
  const close = () => { dialog.current?.close(); setDismissed(true); };
  if (dismissed) return null;
  return <dialog ref={dialog} className="victory-scene" data-result={result} data-scored={!!rankResult}
    aria-labelledby="victory-heading" aria-describedby="victory-detail" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="victory-content">
      <button className="victory-close" onClick={close} aria-label={translateUi("승패 연출 닫고 보드 보기")}><X size={36}/></button>
      {sides.map(({color,id,name,background})=>
        <section key={color} className="victory-side" data-color={color} data-outcome={!winner?'draw':color===winner?'won':'lost'}>
          <img className="victory-art" src={background || '/media/ai-ranks/easy.webp'} alt=""/>
          <div className="victory-banner">
            <svg className="victory-standard" viewBox="0 0 480 1160" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 0V1010L240 1156 479 1010V0" fill="var(--cloth)" stroke="currentColor" strokeWidth="3"/>
              <path d="M15 0V1001L240 1138 465 1001V0M25 0V995L240 1126 455 995V0" fill="none" stroke="currentColor" strokeOpacity=".7" strokeWidth="2"/>
              <path d="M25 89L240 180 455 89M25 107L240 198 455 107" fill="none" stroke="currentColor" strokeWidth="2" opacity=".65"/>
              <path d="M25 107l215 91 215-91-215 104Z M240 205l12 23-12 23-12-23Z" fill="currentColor"/>
              <path d="M25 995v-85l14 77 103 66ZM455 995v-85l-14 77-103 66ZM240 1126l-74-45 74 28 74-28Z" fill="currentColor"/>
              <path d="M240 1017l18 34-18 34-18-34Z" fill="none" stroke="currentColor" strokeWidth="3"/>
              <path d="M240 1034l9 17-9 17-9-17Z" fill="currentColor"/>
            </svg>
            <div className="victory-emblem">
              {color===winner && <Crown className="victory-crown" size={54} aria-label={ko?'승자':localize('Winner')}/>}
              {hasCivilizationIcon(id)?<CivilizationIcon civilization={id} color={color} size={188}/>:<Shield size={120}/>}
            </div>
            <span>{color==='w'?(ko?'백 진영':localize('White')):(ko?'흑 진영':localize('Black'))}{perspective===color && (ko?' · 나':localize(' · You'))}</span>
            <h3>{name}</h3>
            {loadouts && <div className="victory-loadout">
              {categories.map(({id:category})=>{
                const card=skills[id][category].find(s=>s.id===loadouts[color][category]);
                return card && <div key={category} title={translateUi(card.name)} aria-label={translateUi(card.name)} role="img">
                  <SkillSymbol skill={card} civilization={id} color={color}/>
                </div>;
              })}
            </div>}
          </div>
        </section>)}
      <div className="victory-summary">
        <div className="victory-crest" >
          <LaurelBranches/>
          <Icon aria-hidden="true" size={88} strokeWidth={1.45}/>
          <h2 id="victory-heading" data-long={ko ? headline.length>2 : headline.length>7}>{headline}</h2>
          <div className="victory-ribbon" aria-hidden="true">{ko?result.toUpperCase():localize('CIVILIZATION CHESS')}</div>
        </div>
        <div className="victory-score">{!winner?'½  –  ½':winner==='w'?'1  –  0':'0  –  1'}</div>
        <p id="victory-detail">{translateUi(detail)}</p>
        <small>{ko?`총 ${actions}수 · ${completed}턴 완료`:moveCount(actions)+' · '+moveCount(completed,true)}</small>
        {visible&&rankResult&&<RankResultScene result={rankResult} key={rankResult.points+':'+rankResult.change}/>}
      </div>
      {notice}
      <div className="victory-actions">
        {onAnalyze && <button onClick={()=>{close();onAnalyze();}}><ChartNoAxesCombined/>{ko?'분석하기':localize('Analyze game')}</button>}
        <button onClick={() => { close(); onNew(); }}><Swords/>{translateUi("다시 대전")}</button>
        <button onClick={close}>{translateUi("보드 보기")}</button>
      </div>
    </div>
  </dialog>;
}
