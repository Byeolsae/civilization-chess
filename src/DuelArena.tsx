import { createPortal } from 'react-dom';
import { useDuelMotion } from './useDuelMotion';
import { useRef, useState, useEffect, type CSSProperties } from 'react';
import type { Square } from 'chess.js';
import { Hourglass, Swords, RotateCcw } from 'lucide-react';
import { DUEL_TURN_MS, AbilityGame, type AbilityAction } from './AbilityGame';
import type { Players } from './game';
import { translateUi } from './i18n';
import Piece from './Piece';
import './duelArena.css';

function DuelClock({game}:{game:AbilityGame}) {
  const [,refresh]=useState(0);
  useEffect(()=>{
    const timer=setInterval(()=>refresh(n=>n+1),50);
    return ()=>clearInterval(timer);
  },[]);
  const ms=game.state.duel?.remainingMs??0;
  return <div role="timer" className={'duel-countdown'+(ms<=2000?' urgent':'')}>
    <Hourglass size={18}/>
    <strong>{(Math.ceil(ms/100)/10).toFixed(1)}s</strong>
    <div className="duel-seconds">{Array.from({length:5},(_,i)=>
      <i key={i}><b style={{transform:'scaleX('+Math.min(1,Math.max(0,ms/(DUEL_TURN_MS/5)-i))+')'}}/></i>
    )}</div>
  </div>;
}

function ArenaClash(){
  return <svg className="duel-clash" viewBox="-110 -110 220 220" aria-hidden="true">
    <g className="clash-ring" fill="none" stroke="#ffe096">
      <circle r="77" strokeWidth="5"/><circle r="85" strokeDasharray="3 8" strokeWidth="7"/>
    </g>
    {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
      <g className="clash-blade" stroke="#42211a" strokeWidth="3" strokeLinejoin="round">
        <path fill="#8d2429" d="M-78 64L-49 35L-35 49L-64 78Z"/>
        <path fill="#fff1d1" d="M-56 34L40 -61L73 -73L61 -40L-34 56Z"/>
        <path fill="#b9aba1" stroke="none" d="M-43 43L68 -68L59 -41L-35 53Z"/>
        <path fill="#e1a94d" d="M-69 27L-59 18L-18 59L-27 69Z"/>
        <circle cx="-72" cy="72" r="10" fill="#ffda82"/>
      </g>
    </g>)}
    <path className="clash-flare" fill="#fffadf" d="M0 -88L8 -10L70 0L9 9L0 88L-9 10L-70 0L-8 -9Z"/>
  </svg>;
}

export default function DuelArena({game,players,enabled,onAction,embedded=false,onUndo,undoEnabled=false,undoLabel='한 수 무르기'}:{game:AbilityGame;players:Players;enabled:boolean;embedded?:boolean;onUndo?:()=>void;undoEnabled?:boolean;undoLabel?:string;onAction:(action:AbilityAction)=>void}) {
  const root=useRef<HTMLDivElement>(null);
  const motion=useDuelMotion(root,game,enabled,onAction);
  const duel=game.state.duel!;
  const flipped=duel.initiator==='b';
  const actor=[duel.attacker,duel.defender].find(id=>game.state.pieces[id].owner===game.turn())!;
  const actions=enabled?game.actions():[];
  const destinations=new Map(actions.filter(a=>a.kind==='duel').map(a=>[a.to,a]));
  const ghost=motion.visual ? game.state.pieces[motion.visual.id] : null;
  return <div className={`duel-overlay ${embedded?'embedded-duel':''}`} role={embedded?'region':'dialog'} aria-modal={embedded?undefined:true} aria-label={translateUi('콜로세움 결투')}>
    <div className="colosseum-scenery" aria-hidden="true"/><section className={`duel-arena ${motion.collapsing?'arena-collapse':''}`}>
      <header><Swords size={24}/><div><h2>{translateUi('콜로세움 결투')}</h2><p>{translateUi('매 턴 5초 · 시간 초과 시 해당 기물 즉사')}</p></div><b>{duel.actions+1} / 8</b></header>
      {!embedded&&<DuelClock game={game}/>}
      <div className="duel-phase">{translateUi(duel.actions<4?'8×8 · 4번째 행동 후 외곽 붕괴':'6×6 · 8번째 행동까지 생존')}<span>{translateUi(actor===duel.attacker?'글라디아토르의 차례':'생존자의 차례')}</span></div>
      <div className="arena-floor">{duel.actions===0&&<ArenaClash/>}<div ref={root} className={`colosseum-board ${duel.actions>=4?'is-contracted':''}`}>
        {Array.from({length:64},(_,i)=>{
          const x=flipped?7-i%8:i%8,y=flipped?Math.floor(i/8):7-Math.floor(i/8);
          const square=`${'abcdefgh'[x]}${y+1}` as Square;
          const id=[duel.attacker,duel.defender].find(id=>duel.positions[id]===square);
          const p=id?game.state.pieces[id]:null;
          const edge=x===0||x===7||y===0||y===7;
          const collapsed=edge&&duel.actions>=4;
          return <button key={square} style={edge?{"--fall-delay":((x+y)%5)*44+"ms"} as CSSProperties:undefined} data-duel-square={square} className={`duel-square ${(x+y)%2?'light':'dark'} ${collapsed?'collapsed':''} ${edge&&duel.actions===3?'danger':''} ${id===actor?'acting':''} ${motion.visual?.id===id&&id?'duel-drag-origin':''} ${motion.visual?.over===square&&destinations.has(square)?'duel-drop-target':''}`} disabled={!enabled||collapsed} aria-label={`${square}${id===duel.attacker?' · '+translateUi('글라디아토르'):''}`} onClick={()=>motion.click(square)} onPointerDown={e=>motion.down(e,id)} onPointerMove={motion.move} onPointerUp={motion.up} onPointerCancel={motion.cancel} onLostPointerCapture={motion.clear}>
            <small>{square}</small>{p&&<Piece type={p.type} color={p.owner} civilization={players[p.owner]} skill={game.loadouts[p.owner].piece} lives={p.lives} revived={p.revived}/>}{destinations.has(square)&&<i className={p?'duel-capture':'duel-dot'}/>}
          </button>;
        })}
      </div><div className="arena-dust" aria-hidden="true"/></div>
      <p className="duel-instructions">{translateUi(actor===duel.attacker?'이동·공격은 퀸처럼. 제한 안에 상대를 잡으세요.':'원래 기물의 이동으로 버티세요. 외곽에 남으면 즉사합니다.')}</p>
      {onUndo&&<button className="duel-undo" disabled={!undoEnabled} onClick={()=>{motion.clear();onUndo();}}><RotateCcw size={16}/>{translateUi(undoLabel)}</button>}
      {!enabled&&<p className="duel-wait">{translateUi('상대의 결투 행동을 기다리는 중')}</p>}
      {actions.some(a=>a.kind==='pass')&&<button className="primary-button" onClick={()=>onAction(actions.find(a=>a.kind==='pass')!)}>{translateUi('행동 대기')}</button>}
    </section>
    {motion.visual&&ghost&&createPortal(<div className="duel-drag-piece" style={{left:motion.visual.x,top:motion.visual.y,width:motion.visual.size,height:motion.visual.size}}><Piece type={ghost.type} color={ghost.owner} civilization={players[ghost.owner]} skill={game.loadouts[ghost.owner].piece} lives={ghost.lives} revived={ghost.revived}/></div>,document.body)}
  </div>;
}
