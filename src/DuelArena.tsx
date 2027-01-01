import ArenaRim from './ArenaRim';
import { useDuelReturn, type DuelDeparture } from './useDuelDeparture';
import './arenaEntrance.css';
import { createPortal } from 'react-dom';
import { useDuelMotion } from './useDuelMotion';
import { useRef, useState, useEffect, type CSSProperties } from 'react';
import type { Square } from 'chess.js';
import { Hourglass, Swords, RotateCcw } from 'lucide-react';
import { DUEL_ENTRY_MS, DUEL_TURN_MS, AbilityGame, type AbilityAction } from './AbilityGame';
import type { Players } from './game';
import { formatMessage, translateUi, useLocale } from './i18n';
import Piece from './Piece';
import './duelArena.css';

function DuelClock({game}:{game:AbilityGame}) {
  const locale = useLocale();
  const [,refresh]=useState(0);
  useEffect(()=>{
    const timer=setInterval(()=>refresh(n=>n+1),50);
    return ()=>clearInterval(timer);
  },[]);
  const ms=game.state.duel?.remainingMs??0;
  return <div role="timer" className={'duel-countdown'+(ms<=2000?' urgent':'')}>
    <Hourglass size={18}/>
    <strong>{formatMessage('{0}초', [(Math.ceil(ms/100)/10).toLocaleString(locale, {minimumFractionDigits:1, maximumFractionDigits:1})])}</strong>
    <div className="duel-seconds">{Array.from({length:5},(_,i)=>
      <i key={i}><b style={{transform:'scaleX('+Math.min(1,Math.max(0,ms/(DUEL_TURN_MS/5)-i))+')'}}/></i>
    )}</div>
  </div>;
}

export default function DuelArena({game,players,departure,enabled,onAction,embedded=false,onUndo,undoEnabled=false,undoLabel='한 수 무르기'}:{departure?:DuelDeparture;game:AbilityGame;players:Players;enabled:boolean;embedded?:boolean;onUndo?:()=>void;undoEnabled?:boolean;undoLabel?:string;onAction:(action:AbilityAction)=>void}) {
  const root=useRef<HTMLDivElement>(null);
  const duel=game.state.duel!;
  const entry=useRef(duel.entryMs).current;
  const [opening,setOpening]=useState(entry>0);
  useEffect(()=>{
    if(!entry)return;
    const timer=setTimeout(()=>setOpening(false),entry);
    return ()=>clearTimeout(timer);
  },[entry]);
  useDuelReturn(root,departure);
  const entering=!departure && opening && duel.actions===0;
  const contracted=duel.actions>=4||!!departure?.collapse;
  const interactive=enabled&&!entering;
  const motion=useDuelMotion(root,game,interactive,onAction);
  const collapsing=motion.collapsing||!!departure?.collapse;
  const flipped=duel.initiator==='b';
  const actor=[duel.attacker,duel.defender].find(id=>game.state.pieces[id].owner===game.turn())!;
  const actions=interactive?game.actions():[];
  const destinations=new Map(actions.filter(a=>a.kind==='duel').map(a=>[a.to,a]));
  const ghost=motion.visual ? game.state.pieces[motion.visual.id] : null;
  const outcome=departure?.action.kind==='duel-timeout'?'결투 시간 초과':!departure?.survivor?'동시 탈락':departure.survivor===duel.attacker?'글라디아토르 승리':'생존자 승리';
  const arena=<div style={{'--departure':departure?.duration+'ms','--entry-time':DUEL_ENTRY_MS+'ms','--entry-offset':(entry-DUEL_ENTRY_MS)+'ms'} as CSSProperties} className={`duel-overlay ${departure?'is-departing':''} ${embedded?'embedded-duel':'live-colosseum'} ${entering?'is-arriving':''}`} role={embedded?'region':'dialog'} aria-modal={embedded?undefined:true} aria-label={translateUi('콜로세움 결투')}>
    {entering&&<div className="arena-entrance" aria-hidden="true"><i/><i/></div>}
    <div className="colosseum-scenery" aria-hidden="true"/><section className={`duel-arena ${collapsing?'arena-collapse':''}`}>
      <header><Swords size={24}/><div><h2>{translateUi('콜로세움 결투')}</h2><p>{formatMessage('차례마다 {0}초 · 시간 초과 시 해당 기물 즉사', [DUEL_TURN_MS / 1000])}</p></div><b>{duel.actions+1} / 8</b></header>
      {departure?<strong className="duel-result">{translateUi(outcome)}</strong>:!embedded&&<DuelClock game={game}/>}
      <div className="duel-phase">{translateUi(duel.actions<4?'8×8 · 4번째 행동 후 외곽 붕괴':'6×6 · 8번째 행동까지 생존')}<span>{translateUi(actor===duel.attacker?'글라디아토르의 차례':'생존자의 차례')}</span></div>
      <div className="arena-floor"><div ref={root} className={`colosseum-board ${entering?'entering-arena':''} ${contracted?'is-contracted':''}`}>

        {Array.from({length:64},(_,i)=>{
          const x=flipped?7-i%8:i%8,y=flipped?Math.floor(i/8):7-Math.floor(i/8);
          const square=`${'abcdefgh'[x]}${y+1}` as Square;
          const id=[duel.attacker,duel.defender].find(id=>duel.positions[id]===square);
          const p=id?game.state.pieces[id]:null;
          const edge=x===0||x===7||y===0||y===7;
          const collapsed=edge&&contracted;
          const danger=edge&&!contracted&&duel.actions===3;
          const delay=Math.max(Math.min(x,7-x),Math.min(y,7-y))*48+(i*19%41);
          const fracture=(x+3*y)%4;
          const texture=(i%8)*100/7+'% '+Math.floor(i/8)*100/7+'%';
          return <button key={square} style={{"--fall-delay":delay+"ms","--fracture":fracture*90+"deg","--tile-position":texture,backgroundPosition:texture} as CSSProperties} data-duel-square={square} className={`duel-square ${(x+y)%2?'light':'dark'} ${collapsed?'collapsed':''} ${danger?'danger':''} ${id===actor?'acting':''} ${motion.visual?.id===id&&id?'duel-drag-origin':''} ${motion.visual?.over===square&&destinations.has(square)?'duel-drop-target':''}`} disabled={!interactive||collapsed} aria-label={`${square}${id===duel.attacker?' · '+translateUi('글라디아토르'):''}`} onClick={()=>motion.click(square)} onPointerDown={e=>motion.down(e,id)} onPointerMove={motion.move} onPointerUp={motion.up} onPointerCancel={motion.cancel} onLostPointerCapture={motion.clear}>
            {(danger || (collapsed && collapsing))&&<ArenaRim falling={collapsed}/>}
            <small>{square}</small>{p&&<Piece type={p.type} color={p.owner} civilization={players[p.owner]} skill={game.loadouts[p.owner].piece} lives={p.lives} revived={p.revived}/>}{destinations.has(square)&&<i className={p?'duel-capture':'duel-dot'}/>}
          </button>;
        })}
      </div></div>
      <p className="duel-instructions">{translateUi(actor===duel.attacker?'이동·공격은 퀸처럼. 제한 안에 상대를 잡으세요.':'원래 기물의 이동으로 버티세요. 외곽에 남으면 즉사합니다.')}</p>
      {onUndo&&<button className="duel-undo" disabled={entering||!undoEnabled} onClick={()=>{motion.clear();onUndo();}}><RotateCcw size={16}/>{translateUi(undoLabel)}</button>}
      {!enabled&&!departure&&<p className="duel-wait">{translateUi('상대의 결투 행동을 기다리는 중')}</p>}
      {actions.some(a=>a.kind==='pass')&&<button className="primary-button" onClick={()=>onAction(actions.find(a=>a.kind==='pass')!)}>{translateUi('행동 대기')}</button>}
    </section>
    {motion.visual&&ghost&&createPortal(<div className="duel-drag-piece" style={{left:motion.visual.x,top:motion.visual.y,width:motion.visual.size,height:motion.visual.size}}><Piece type={ghost.type} color={ghost.owner} civilization={players[ghost.owner]} skill={game.loadouts[ghost.owner].piece} lives={ghost.lives} revived={ghost.revived}/></div>,document.body)}
  </div>;
  return embedded?arena:createPortal(arena,document.body);
}
