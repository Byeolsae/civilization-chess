import { translateUi, useLocale } from './i18n';
import { useEffect, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { ChartNoAxesCombined, Crown, Handshake, Shield, Swords, X } from 'lucide-react';
import CivilizationIcon, { hasCivilizationIcon } from './CivilizationIcon';
import { civilizations } from './civilizations';
import { civilizationMedia } from './civilizationMedia';
import type { Players } from './game';
import { categories, skills, type Loadouts } from './draft';
import SkillSymbol from './SkillSymbol';
import VictoryStandard from './VictoryStandard';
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

export default function VictoryScene({ winner, players, detail, onNew, onAnalyze, perspective, delay=0, actions, loadouts }: {
  winner: Color | null; players: Players; perspective?: Color; delay?:number; detail: string;
  actions: number; loadouts: Loadouts | null; onAnalyze?: () => void; onNew: () => void;
}) {
  const ko = useLocale() === 'ko';
  const dialog = useRef<HTMLDialogElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const result = !winner ? 'draw' : perspective && winner !== perspective ? 'defeat' : 'victory';
  const Icon = result==='draw' ? Handshake : result==='defeat' ? Swords : Crown;
  const title = result==='draw' ? (ko?'무승부':'Draw') : result==='defeat' ? (ko?'패배':'Defeat') : (ko?'승리':'Victory');
  const sides = (['w','b'] as const).map(color=>{
    const id = players[color];
    const civ = civilizations.find(c=>c.id===id)!;
    return {color,id,name:ko?civ.name:civ.english,background:civilizationMedia[id]?.background};
  });
  const headline = winner && !perspective ? (ko ? (winner==='w'?'백 승리':'흑 승리') : (winner==='w'?'White wins':'Black wins')) : title;
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    const timer=delay && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? setTimeout(()=>element?.showModal(),delay):undefined;
    if(timer===undefined)element?.showModal();
    return () => { clearTimeout(timer); element?.close(); previous?.focus(); };
  }, [delay]);
  const close = () => { dialog.current?.close(); setDismissed(true); };
  if (dismissed) return null;
  return <dialog ref={dialog} className="victory-scene" data-result={result}
    aria-labelledby="victory-heading" aria-describedby="victory-detail" onCancel={event => { event.preventDefault(); close(); }}>
    <div className="victory-content">
      <button className="victory-close" onClick={close} aria-label={translateUi("승패 연출 닫고 보드 보기")}><X size={36}/></button>
      {sides.map(({color,id,name,background})=>
        <section key={color} className="victory-side" data-color={color} data-outcome={!winner?'draw':color===winner?'won':'lost'}>
          <img className="victory-art" src={background || '/media/ai-ranks/easy.webp'} alt=""/>
          <div className="victory-banner">
            <VictoryStandard right={color==='b'}/>
            <div className="victory-emblem">
              {color===winner && <Crown className="victory-crown" size={54} aria-label={ko?'승자':'Winner'}/>}
              {hasCivilizationIcon(id)?<CivilizationIcon civilization={id} color={color} size={188}/>:<Shield size={120}/>}
            </div>
            <span>{color==='w'?(ko?'백 진영':'White'):(ko?'흑 진영':'Black')}{perspective===color && (ko?' · 나':' · You')}</span>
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
        <div className="victory-crest" lang={ko?'ko':'en'}>
          <LaurelBranches/>
          <Icon aria-hidden="true" size={88} strokeWidth={1.45}/>
          <h2 id="victory-heading" data-long={ko ? headline.length>2 : headline.length>7}>{headline}</h2>
          <div className="victory-ribbon" aria-hidden="true">{ko?result.toUpperCase():'CIVILIZATION CHESS'}</div>
        </div>
        <div className="victory-score">{!winner?'½  –  ½':winner==='w'?'1  –  0':'0  –  1'}</div>
        <p id="victory-detail">{translateUi(detail)}</p>
        <small>{ko?`총 ${actions}행동`:`${actions} ${actions===1?'action':'actions'}`}</small>
      </div>
      <div className="victory-actions">
        {onAnalyze && <button onClick={()=>{close();onAnalyze();}}><ChartNoAxesCombined/>{ko?'분석하기':'Analyze game'}</button>}
        <button onClick={() => { close(); onNew(); }}><Swords/>{translateUi("다시 대전")}</button>
        <button onClick={close}>{translateUi("보드 보기")}</button>
      </div>
    </div>
  </dialog>;
}
