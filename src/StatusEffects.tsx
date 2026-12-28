import { SandFront } from './SandFront';
import { CharmHeart } from './CharmHeart';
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

function CharmHearts(){
  return <svg className="status-hearts" viewBox="0 0 100 100" aria-hidden="true">
    {[-1,1].map(side=>
      <g key={side} transform={`translate(${50+side*27} 54) scale(${side} 1)`}>
        <g className="status-heart-pop">
          <CharmHeart/>
          <g transform="translate(-22 -23)">
            <path className="heart-glint" d="M0 -12L3 -3 10 0 3 3 0 12 -3 3 -10 0 -3 -3Z"/>
          </g>
        </g>
      </g>)}
  </svg>;
}

function StunStars(){
  return <svg className="status-dizzy" viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="18" rx="32" ry="7" stroke="#674412" strokeWidth="4"/>
    <ellipse cx="50" cy="18" rx="32" ry="7" stroke="#ffe597" strokeWidth="2"/>
    {[0,1,2].map(i=><path key={i} className="stun-star"
      style={{animationDelay:-i*.6+"s",offsetDistance:i*100/3+"%"}}
      d="M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z"
      fill="#ffdd58" stroke="#593915" strokeWidth="2"/>)}
  </svg>;
}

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
    {stun&&<StunStars/>}
    {translateUi(p.charmed&&<CharmHearts/>)}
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
  const until=game.state.stormUntil[viewer];
  const active=until>0 && until>=game.state.turns[viewer];
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    if(active) {
      setVisible(true);
      return;
    }
    if(!visible) return;
    const timer=setTimeout(()=>setVisible(false),380);
    return ()=>clearTimeout(timer);
  },[active,visible]);
  if(!active && (!visible || !until))return null;
  const top=(viewer==='w')!==flipped;
  return <div className={`sandstorm-veil ${top?'top':'bottom'} ${active?'':'is-clearing'}`} aria-hidden="true">
    <SandFront/>
  </div>;
}
