import { CitizenCrown } from './WorldEffects';
import { ShockMark } from './GreekEffects';
import { DisarmedMark } from './MarsStrike';
import { VestaMark } from './VestaFlame';
import { useEffect, useState, type ReactNode } from 'react';
import { translateUi } from './i18n';
import type { Color, Square } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import { effectActive } from './abilityState';
import { Trophy, Scale } from 'lucide-react';
import './statusEffects.css';

export function PieceStatusEffects({game,square}:{game:AbilityGame;square:Square}) {
  const p=game.unit(square);
  const fire=p && game.state.vesta?.[p.owner];
  const flame=p && fire?.carrier===p.id ? <VestaMark count={fire.count} bonus={game.state.vestaBonus===p.id}/> : null;
  const crown=p?.type==='p' && game.loadouts[p.owner].passive==='democracy' && !game.lastActionKind && !game.placementOwner();
  const mark=crown?<>{flame}<CitizenCrown file={square.charCodeAt(0)-97}/></>:flame;
  const [page,setPage]=useState(0);
  const trojan=!!p && p.type==='n' && game.loadouts[p.owner].piece==='trojan';
  const hasEffects=!!p && (['shock','stun','disarm'] as const).some(kind=>effectActive(game.state,p,kind)) || !!p?.charmed || !!p?.question;
  const hasJudgment=!!p?.judgment && !p.judgment.executedAt;
  const hasGlory=!!p && (game.state.extraAction===p.id || p.glory>0);
  const pageCount=trojan ? 1+Number(hasEffects)+Number(hasJudgment)+Number(hasGlory) : 1;
  useEffect(()=>{
    setPage(0);
    if(pageCount<2)return;
    const timer=setInterval(()=>setPage(value=>(value+1)%pageCount),3500);
    return ()=>clearInterval(timer);
  },[p?.id,pageCount]);
  if(!p)return null;
  const shock=effectActive(game.state,p,'shock'),stun=effectActive(game.state,p,'stun'),disarm=effectActive(game.state,p,'disarm');
  const glory=game.state.extraAction===p.id ? 3 : p.glory;
  const judgment = p.judgment&&!p.judgment.executedAt ? <span className={`judgment-status ${p.judgment.kills?'is-heavy':''}`}><Scale size={17}/><b key={p.judgment.kills}>{p.judgment.kills}<small>/2</small></b></span> : null;
  const trophies = glory>0 ? <span className="glory-trophies">{[0,1,2].map(i=><Trophy key={i} className={i<glory?'filled':'empty'} />)}</span> : null;
  const effects = <>
    {p.question&&<svg className="philosophy-question" viewBox="0 0 100 100"><g transform="translate(67 20) rotate(14)">{["#152638","#fff193"].map((color,i)=><path key={color} d="M-9 -6C-9 -18 11 -18 10 -7Q10 -3 4 0Q0 2 0 5M0 13v.2" stroke={color} strokeWidth={i?6:11}/>)}</g></svg>}
    {shock&&<ShockMark/>}
    {translateUi(stun&&<svg className="status-dizzy" viewBox="0 0 100 100"><g className="dizzy-orbit"><path d="M27 25 c-12,-10 -24,7 -12,13 c10,5 17,-8 8,-11 c-6,-2 -8,5 -3,6"/><path d="M81 19 c-12,-10 -24,7 -12,13 c10,5 17,-8 8,-11 c-6,-2 -8,5 -3,6"/><path d="M59 12 c-9,-7 -18,5 -9,9 c7,4 12,-6 6,-8"/></g></svg>)}
    {translateUi(p.charmed&&<span className="status-hearts"><i>♥</i><i>♥</i><i>♥</i></span>)}
    {translateUi(disarm&&<DisarmedMark/>)}
  </>;
  if(trojan){
    const cargo=<span className="trojan-passengers">{[0,1,2,3].map(i=><svg key={i} className={i<p.cargo.length?'filled':'empty'} viewBox="0 0 16 22"><circle cx="8" cy="5" r="3"/><path d="M5 9h6l-1 3 1 3 3 3v2H2v-2l3-3 1-3Z"/></svg>)}</span>;
    const pages: {id:string;node:ReactNode}[]=[{id:'cargo',node:cargo}];
    if(judgment)pages.push({id:'judgment',node:judgment});
    if(trophies)pages.push({id:'glory',node:trophies});
    if(hasEffects)pages.push({id:'effects',node:effects});
    return <>{mark}<span className="piece-status-effects trojan-status" aria-hidden="true">{pages.map((item,index)=><span key={item.id} className={`trojan-status-page ${index===page%pages.length?'visible':''}`}>{item.node}</span>)}</span></>;
  }
  if(!hasEffects&&!judgment&&!trophies)return mark;
  return <>{mark}<span className={`piece-status-effects ${glory>0&&judgment?'alternating-stacks':''}`} aria-hidden="true">{judgment}{effects}{trophies}</span></>;
}
export function Sandstorm({game,viewer,flipped}:{game:AbilityGame;viewer:Color;flipped:boolean}) {
  if(game.state.stormUntil[viewer]<=0||game.state.stormUntil[viewer]<game.state.turns[viewer])return null;
  const top=(viewer==='w')!==flipped;
  return <div className={`sandstorm-veil ${top?'top':'bottom'}`} aria-hidden="true"><div className="sand-cloud sand-cloud-back"/><div className="sand-cloud sand-cloud-front"/><div className="sand-grains"/><div className="world-storm">{Array.from({length:24},(_,i)=><i key={i} style={{top:(i*37%100)+"%",animationDelay:i*19+"ms"}}/>)}</div></div>;
}
