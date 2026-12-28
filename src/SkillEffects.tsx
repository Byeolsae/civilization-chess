import { CharmHeart, charmHeartPath } from './CharmHeart';
import { UnderworldGate, UnderworldSeal } from './UnderworldGate';
import { slamContact } from './GreekEffects';
import { TROJAN_RAMP_MS, TROJAN_ARRIVAL_MS, ZEUS_HIT_MS, MINOTAUR_HIT_MS } from './skillTiming';
import { PyramidBorders, WorldEffect } from './WorldEffects';
import { passiveVisuals } from './passiveVisuals';
import { MarsStrike } from './MarsStrike';
import { VestaEffect } from './VestaFlame';
import SiegeWall from './SiegeWall';
import { playThunder, playChargeImpact } from './pieceSound';
import { MEDIA_SETTINGS_KEY, parseMediaPreferences } from './civilizationMedia';
import BallistaShot from './BallistaShot';
import { SPHINX_HIT_MS, BALLISTA_EFFECT_MS, BALLISTA_HIT_MS, BALLISTA_LAUNCH_MS, BALLISTA_DESTRUCTION_MS, BALLISTA_COOLDOWN_FADE_MS, POSEIDON_WAVE_MS, POSEIDON_RETURN_MS, POSEIDON_EFFECT_MS } from './skillTiming';
import { createPortal } from 'react-dom';
import { civilizationAppearance } from './civilizations';
import type { Players } from './game';
import { specialPieceVariant } from './specialPieces';
import { translateUi } from './i18n';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Chess } from 'chess.js';
import { AbilityGame, abilityNames, type AbilityAction } from './AbilityGame';
import { boardPoint, impactPoint, skillEffects, type SkillEffect } from './skillEffectEvents';
import './skillEffects.css';

type PlayingEffect = SkillEffect & { id: number };
const CHARGE_WINDUP = 125;
function chargeTiming(length: number) {
  const run = 105 + length * .22;
  return {run, impact:CHARGE_WINDUP + run};
}
type Point = { x:number; y:number };
const BOUNCE_MS = 380;
function contactDelay(origin:Point, start:Point, length:number) {
  // Match the bow of the ship, including the pullback and the overshoot.
  const distance = Math.hypot(start.x-origin.x,start.y-origin.y);
  return CHARGE_WINDUP + (distance-45)/(length+19)*chargeTiming(length).run;
}

function ChargeContacts({effect,flipped,victim}:{effect:SkillEffect; flipped:boolean; victim?:string}) {
  const id = useId();
  const origin = boardPoint(effect.from,flipped), end = boardPoint(effect.to,flipped);
  const length = Math.hypot(end.x-origin.x,end.y-origin.y);
  return <g className="ram-contacts">{effect.displacements?.map(move=>{
    if (move.from === effect.from) return null;
    const start = boardPoint(move.from,flipped);
    const delay = contactDelay(origin,start,length);
    const style = {'--contact':delay+'ms','--landing':(delay+BOUNCE_MS*.61)+'ms'} as CSSProperties;
    if (!move.to) {
      if (!victim || move.from !== effect.chargeVictim) return null;
      return <g key={move.from} transform={`translate(${start.x} ${start.y})`} style={style}>
        <image className="ram-intact" href={victim} x="-44" y="-44" width="88" height="88"/>
        {Array.from({length:8},(_,i)=>{
          const a = i*Math.PI/4, b = a+Math.PI/4;
          const radius = 65+i%3*13;
          const clip = id+'-chip-'+i;
          return <g key={i} className="ram-chip" style={{
            '--dx':Math.cos(a+Math.PI/8)*radius+'px',
            '--dy':Math.sin(a+Math.PI/8)*radius+'px',
            '--spin':(i%2?95:-110)+'deg'
          } as CSSProperties}>
            <defs><clipPath id={clip}><polygon points={`0,0 ${80*Math.cos(a)},${80*Math.sin(a)} ${80*Math.cos(b)},${80*Math.sin(b)}`}/></clipPath></defs>
            <image href={victim} x="-44" y="-44" width="88" height="88" clipPath={`url(#${clip})`}/>
          </g>;
        })}
        <circle className="ram-crack" r="44" fill="none" stroke="#ffac59" strokeWidth="5"/>
        <path className="ram-burst" fill="#fff5c8" stroke="#ff9442" strokeWidth="2" d="M-65 -43 -12 -24 9 -67 17 -18 66 -32 29 5 61 47 7 23 -16 65 -20 17 -68 26 -31 -5Z"/>
      </g>;
    }
    const finish = boardPoint(move.to,flipped);
    const angle = Math.atan2(finish.y-start.y,finish.x-start.x)*180/Math.PI;
    return <g key={move.from} style={style}>
      <g transform={`translate(${start.x} ${start.y}) rotate(${angle})`}>
        <path className="ram-skid" d="M7 -12Q48 -25 81 -15 M0 0H63 M12 11Q43 18 74 14" stroke="#fff4cc" strokeWidth="4" strokeLinecap="round" fill="none"/>
      </g>
      <g transform={`translate(${finish.x} ${finish.y+29})`}>
        <ellipse className="ram-landing" rx="37" ry="10" stroke="#ffe8ac" strokeWidth="4" fill="none"/>
      </g>
    </g>;
  })}</g>;
}

const CHARM_HIT_MS = 720;
const MINOTAUR_JUMP_MS = 720;
const MINOTAUR_DIZZY_DELAY_MS = MINOTAUR_HIT_MS + MINOTAUR_JUMP_MS;
const labels: Record<string, string> = { roads:'로마의 도로',legion:'군단','twelve-tables':'12표법',pyramid:'피라미드의 축복',nile:'나일강의 범람',democracy:'민주주의',philosophy:'철학',answer:'철학',olympics:'올림픽',glory:'영광', 'pilum-end':'무장 해제 종료','vesta-out':'성화 소멸','siege-end':'포위망 해제', 'guard-block':'근위 방어', judgment: '심장의 심판', shield: '방패 파괴', revive: '미라 부활', sphinx: '수수께끼 방어' };
export default function SkillEffects({ game, flipped, players }: { game: Chess; flipped: boolean; players: Players }) {
  const count = game.history().length;
  const placement = game instanceof AbilityGame ? game.placementOwner() : undefined;
  const previous = useRef({ game, count, flipped, state: game instanceof AbilityGame ? structuredClone(game.state) : null });
  const serial = useRef(0);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const [playing, setPlaying] = useState<PlayingEffect[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const layer = useRef<HTMLDivElement>(null);
  const playedImpact = useRef(0);
  const impact = [...playing].reverse().find(e => ['minotaur', 'zeus', 'poseidon', 'guard-block'].includes(e.skill) || (e.skill==='shield' && !!e.victim));
  useLayoutEffect(() => {
    if (!impact || impact.id <= playedImpact.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    playedImpact.current = impact.id;
    const board = layer.current?.closest('.board-section');
    if (!board) return;
    if (impact.skill === 'poseidon') {
      const direction = screenDirection(impact.direction, flipped);
      const distance = Math.min(26, board.getBoundingClientRect().width * .038);
      const x = direction === 0 ? distance : direction === 1 ? -distance : 0;
      const y = direction === 2 ? -distance : direction === 3 ? distance : 0;
      const duration = POSEIDON_WAVE_MS + POSEIDON_RETURN_MS;
      const wave = Array.from(layer.current?.querySelectorAll('.fx-wave') ?? []).at(-1);
      const dx = direction === 0 ? 800 : direction === 1 ? -800 : 0;
      const dy = direction === 2 ? -800 : direction === 3 ? 800 : 0;
      const push=(ms:number,forward:number,side:number)=>({
        transform:'translate('+(x*forward-y*side)+'px,'+(y*forward+x*side)+'px)',
        offset:ms/duration,easing:'ease-out'
      });
      const motion=board.animate([
        push(0,0,0),push(85,-.22,0),push(170,.66,.13),push(242,.46,-.14),
        push(325,.88,.12),push(402,.68,-.08),push(POSEIDON_WAVE_MS,1,0),
        push(POSEIDON_WAVE_MS+140,-.23,0),push(POSEIDON_WAVE_MS+220,.09,0),push(duration,0,0)
      ],{duration});
      const sweep = wave?.animate([
        { transform: 'translate(0,0)' },
        { transform: `translate(${dx}px,${dy}px)` },
      ], { duration: POSEIDON_WAVE_MS, easing: 'linear', fill: 'forwards' });
      const startTime = document.timeline.currentTime;
      motion.startTime = startTime;
      if (sweep) sweep.startTime = startTime;
      return () => { motion.cancel(); sweep?.cancel(); };
    }
    const thunder=impact.skill==='zeus';
    const offsets=thunder?[[0,0],[0,11],[-6,-6],[5,4],[-3,-3],[3,2],[-2,0],[0,0]]:[[0,0],[0,7],[-4,-3],[4,2],[-2,0],[0,0]];
    const motion=board.animate(offsets.map(([x,y])=>({transform:'translate('+x+'px,'+y+'px)'})),{
      duration:thunder?335:315,delay:thunder?ZEUS_HIT_MS:impact.skill==='minotaur'?MINOTAUR_HIT_MS:450
    });
    return ()=>motion.cancel();
  }, [impact, flipped]);
  const zap=[...playing].reverse().find(e=>e.skill==='zeus');
  const award=[...playing].reverse().find(e=>e.skill==='olympics'||e.skill==='glory');
  useLayoutEffect(()=>{
    const board=layer.current?.closest('.board');
    if(!board || !zap || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const motions:Animation[]=[];
    if(!zap.blocked)zap.squares.forEach((s,i)=>{
      const cell=board.querySelector('[data-square="'+s+'"]');
      const piece=cell?.querySelector('.piece');
      const arcs=cell?.querySelector('.status-electric');
      const delay=ZEUS_HIT_MS+135*i;
      if(arcs)motions.push(arcs.animate([{opacity:0},{opacity:0}],{duration:delay}));
      if(piece)motions.push(piece.animate([
        {transform:'translate(0,0)',filter:'brightness(1)'},
        {transform:'translate(0,5px) scale(1.16,.79)',filter:'brightness(3)'},
        {transform:'translate(-4px,-3px) rotate(-7deg)'},
        {transform:'translate(4px,1px) rotate(7deg)'},
        {transform:'translate(-3px,0) rotate(-5deg)'},
        {transform:'translate(2px,0) rotate(3deg)'},
        {transform:'translate(0,0)',filter:'brightness(1)'}
      ],{duration:345,delay}));
    });
    return ()=>motions.forEach(a=>a.cancel());
  },[zap,flipped]);
  useLayoutEffect(()=>{
    if(!award || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const row=layer.current?.closest('.board')?.querySelector('[data-square="'+award.to+'"] .glory-trophies');
    const trophy=Array.from(row?.querySelectorAll('.filled')??[]).at(-1);
    const appear=row?.animate([{opacity:0},{opacity:0}],{duration:275});
    const fill=trophy?.animate([{opacity:.25,transform:'scale(.7)'},{opacity:1,transform:'scale(1.5)'},{opacity:1,transform:'scale(1)'}],{duration:320,delay:345,fill:'backwards'});
    return ()=>{appear?.cancel();fill?.cancel()};
  },[award]);
  const strike=[...playing].reverse().find(e=>e.skill==='zeus'||e.skill==='minotaur'||(e.skill==='shield'&&e.victim));
  useLayoutEffect(()=>{
    if(!strike || layer.current?.closest('.live-demo-stage'))return;
    const timer=setTimeout(()=>{
      if(!parseMediaPreferences(localStorage.getItem(MEDIA_SETTINGS_KEY)).moveSound)return;
      if(strike.skill==='zeus')playThunder();
      else playChargeImpact();
    },strike.skill==='zeus'?ZEUS_HIT_MS:strike.skill==='shield'?450:MINOTAUR_HIT_MS);
    return ()=>clearTimeout(timer);
  },[strike]);

  const stomp = [...playing].reverse().find(e => e.skill === 'minotaur');
  useLayoutEffect(() => {
    if (!stomp || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const board = layer.current?.closest('.board');
    const motions: Animation[] = [];
    const cells: Element[] = [];
    const bull=board?.querySelector('[data-square="'+stomp.from+'"] .piece');
    if(bull){
      const duration=MINOTAUR_HIT_MS+310;
      motions.push(bull.animate([
        {transform:'translateY(0)',offset:0},
        {transform:'translateY(-7%) scale(1.09)',offset:MINOTAUR_HIT_MS*.62/duration,easing:'ease-in'},
        {transform:'translateY(7%) scale(1.13,.85)',offset:MINOTAUR_HIT_MS/duration,easing:'ease-out'},
        {transform:'translateY(0) scale(1)',offset:1}
      ],{duration}));
    }
    for (const square of stomp.stunned ?? []) {
      const cell = board?.querySelector(`[data-square="${square}"]`);
      const piece = cell?.querySelector('.piece');
      if (!cell || !piece) continue;
      cell.classList.add('minotaur-airborne'); cells.push(cell);
      const height = Math.min(24,cell.getBoundingClientRect().height*.32);
      const jump = piece.animate([
        {transform:'translateY(0) scale(1)',offset:0,easing:'ease-in'},
        {transform:'translateY(2px) scale(1.04,.94)',offset:.1,easing:'cubic-bezier(.15,.65,.3,1)'},
        {transform:`translateY(${-height}px) scale(.98,1.02)`,offset:.65,easing:'linear'},
        {transform:`translateY(${-height}px) scale(1)`,offset:.72,easing:'cubic-bezier(.65,0,1,.45)'},
        {transform:'translateY(1px) scale(1.07,.91)',offset:.9,easing:'ease-out'},
        {transform:'translateY(0) scale(1)',offset:1},
      ],{duration:MINOTAUR_JUMP_MS,delay:MINOTAUR_HIT_MS,easing:'linear'});
      motions.push(jump);
      const dizzy = cell.querySelector('.status-dizzy');
      if (dizzy) motions.push(dizzy.animate([
        {opacity:0,offset:0},
        {opacity:0,offset:MINOTAUR_DIZZY_DELAY_MS/(MINOTAUR_DIZZY_DELAY_MS+120)},
        {opacity:1,offset:1},
      ],{duration:MINOTAUR_DIZZY_DELAY_MS+120,easing:'linear'}));
      jump.onfinish=()=>cell.classList.remove('minotaur-airborne');
    }
    return ()=>{motions.forEach(m=>m.cancel());cells.forEach(c=>c.classList.remove('minotaur-airborne'));};
  },[stomp,flipped]);
  const sphinx = [...playing].reverse().find(e => e.skill === 'sphinx' && !e.ranged);
  useLayoutEffect(() => {
    if (!sphinx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cell = layer.current?.closest('.board')?.querySelector<HTMLElement>(`[data-square="${sphinx.from}"]`);
    const piece = cell?.querySelector<HTMLElement>('.piece');
    if (!cell || !piece) return;
    const a = boardPoint(sphinx.from,flipped), b = boardPoint(sphinx.to,flipped);
    const dx = b.x-a.x, dy = b.y-a.y, len = Math.hypot(dx,dy);
    if (!len) return;
    const shift = (distance:number) => `translate(${dx/len*distance*cell.offsetWidth/100}px,${dy/len*distance*cell.offsetHeight/100}px)`;
    cell.classList.add('piece-in-motion');
    const motion = piece.animate([
      {transform:shift(0), easing:'ease-in'},
      {transform:shift(len-78), offset:.5, easing:'cubic-bezier(.15,.8,.25,1)'},
      {transform:shift(0), offset:.94},
      {transform:shift(0)},
    ],{duration:SPHINX_HIT_MS*2});
    const clear = () => cell.classList.remove('piece-in-motion');
    motion.onfinish = clear;
    return () => {motion.cancel(); clear();};
  }, [sphinx,flipped]);
  const parry=[...playing].reverse().find(e=>e.skill==='shield'&&e.shieldStyle==='sparta');
  useLayoutEffect(()=>{
    if(!parry||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const pawn=layer.current?.closest('.board')?.querySelector('[data-square="'+parry.to+'"] .piece');
    // The unshielded sprite's viewBox begins 2.5 units farther right.
    const align=pawn?.animate([{translate:'2.5% 0'},{translate:'0% 0'}],{
      duration:360,delay:parry.victim?0:BALLISTA_HIT_MS-450,fill:'backwards',easing:'ease-in-out'
    });
    return ()=>align?.cancel();
  },[parry]);
  const guardBlock=[...playing].reverse().find(e=>e.skill==='guard-block'||(e.skill==='shield'&&e.victim));
  useLayoutEffect(()=>{
    if(!guardBlock||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const piece=layer.current?.closest('.board')?.querySelector(`[data-square="${guardBlock.from}"] .piece`);
    const motion=piece?.animate([{opacity:0},{opacity:0}],{duration:1200});
    return()=>motion?.cancel();
  },[guardBlock,flipped]);
  const charge = [...playing].reverse().find(e => e.skill === 'geobukseon');
  useLayoutEffect(() => {
    if (!charge || layer.current?.closest('.live-demo-stage')) return;
    const a = boardPoint(charge.from,false), b = boardPoint(charge.to,false);
    const {impact} = chargeTiming(Math.hypot(a.x-b.x,a.y-b.y));
    const timer = setTimeout(() => {
      try {
        if (parseMediaPreferences(localStorage.getItem(MEDIA_SETTINGS_KEY)).moveSound) playChargeImpact();
      } catch { /* Storage may be disabled. */ }
    },impact);
    return () => clearTimeout(timer);
  },[charge]);
  useLayoutEffect(() => {
    const board = layer.current?.closest<HTMLElement>('.board');
    if (!board || !charge || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const origin = boardPoint(charge.from, flipped), end = boardPoint(charge.to, flipped);
    const length = Math.hypot(end.x-origin.x,end.y-origin.y);
    const ux = (end.x-origin.x)/length, uy = (end.y-origin.y)/length;
    const { impact } = chargeTiming(length);
    const scale = board.clientWidth/800;
    const along = (distance: number) => ux*distance*scale+'px '+uy*distance*scale+'px';
    const motions: Animation[] = [];
    // The initial kick follows the ship. Each rebound loses energy.
    const frame = board.closest('.board-frame') ?? board;
    motions.push(frame.animate([0,16,-11,8,-5,3,-1,0].map((d,i) => ({
      translate:along(d), offset:[0,.06,.17,.3,.45,.61,.8,1][i]
    })),{duration:330,delay:impact,easing:'linear'}));
    const moving: HTMLElement[] = [];
    for (const move of charge.displacements ?? []) {
      const start = boardPoint(move.from, flipped);
      const ship = move.from === charge.from;
      const delay = ship ? 0 : contactDelay(origin,start,length);
      if (!move.to) continue;
      const cell = board.querySelector<HTMLElement>('[data-square="'+move.to+'"]');
      const piece = cell?.querySelector('.piece');
      if (!piece || !cell) continue;
      cell.classList.add('piece-in-motion');
      moving.push(cell);
      if (ship) {
        const duration = impact+210;
        motions.push(piece.animate([
          {translate:along(-length),offset:0,easing:'ease-out'},
          {translate:along(-length-10),offset:CHARGE_WINDUP/duration},
          {translate:along(9),offset:impact/duration},
          {translate:along(9),offset:(impact+35)/duration,easing:'ease-out'},
          {translate:along(-12),offset:(impact+100)/duration,easing:'ease-in-out'},
          {translate:along(0),offset:1}
        ],{duration}));
      } else {
        const finish = boardPoint(move.to,flipped);
        const dx = finish.x-start.x, dy = finish.y-start.y;
        const tilt = Math.sign(dx || dy);
        // Keep the arc inside the board when the ship runs along the top edge.
        const lift = start.y === 50 && !dy ? -1 : 1;
        const pose = (t:number, height:number, turn:number, size:number, offset:number) => ({
          translate:((t-1)*dx*scale)+'px '+(((t-1)*dy-lift*height)*scale)+'px',
          rotate:(tilt*turn)+'deg',scale:String(size),offset
        });
        motions.push(piece.animate([
          pose(0,0,0,1,0), pose(.24,16,14,1.08,.12), pose(.65,25,26,1.17,.31),
          pose(.96,12,16,1.1,.49), pose(1.09,0,-9,.93,.61),
          pose(1.02,6,-5,1.04,.78), pose(1,0,0,1,1)
        ],{duration:BOUNCE_MS,delay,fill:'backwards'}));
      }
      motions.push(cell.animate([{zIndex:ship?5:6},{zIndex:ship?5:6}],{duration:ship ? impact+210 : delay+BOUNCE_MS}));
    }
    return () => {
      motions.forEach(m => m.cancel());
      moving.forEach(cell => cell.classList.remove('piece-in-motion'));
    };
  }, [charge, flipped]);
  const shot = [...playing].reverse().find(e => e.skill === 'ballista');
  useLayoutEffect(() => {
    if (!shot || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const board = layer.current?.closest('.board');
    const piece = board?.querySelector(`[data-square="${shot.from}"] .piece`);
    const a = boardPoint(shot.from, flipped), b = boardPoint(shot.to, flipped);
    const distance = Math.hypot(b.x-a.x,b.y-a.y);
    const recoil = (board?.getBoundingClientRect().width ?? 800) / 800 * 10;
    const x = -(b.x-a.x)/distance*recoil, y = -(b.y-a.y)/distance*recoil;
    const motion = piece?.animate([
      {transform:'translate(0,0) scale(1)',offset:0},
      {transform: 'translate(0,2px) scale(1.04,.94)',offset:BALLISTA_LAUNCH_MS/(BALLISTA_LAUNCH_MS+280)},
      {transform: `translate(${x}px,${y}px) scale(.97,1.03)`,offset:(BALLISTA_LAUNCH_MS+35)/(BALLISTA_LAUNCH_MS+280)},
      {transform:'translate(0,0) scale(1)',offset:1},
    ],{duration:BALLISTA_LAUNCH_MS+280,easing:'linear'});
    // Strike in the bolt's direction, then rapidly damp the recoil. The delay is
    // shared with the projectile and victim so loading never shakes the board.
    const surface = board?.closest('.board-section') ?? board;
    const shake = surface?.animate([
      {transform:'translate(0,0)',offset:0},
      {transform:`translate(${-x}px,${-y}px)`,offset:.1},
      {transform:`translate(${x*.75}px,${y*.75}px)`,offset:.23},
      {transform:`translate(${-x*.45-y*.2}px,${-y*.45+x*.2}px)`,offset:.39},
      {transform:`translate(${x*.25}px,${y*.25}px)`,offset:.58},
      {transform:`translate(${-x*.1}px,${-y*.1}px)`,offset:.78},
      {transform:'translate(0,0)',offset:1},
    ],{duration:360,delay:BALLISTA_HIT_MS,easing:'linear'});
    // The cooldown is committed immediately, but its board badge waits until
    // the victim finishes breaking apart (or the shield absorbs the hit).
    const badge = board?.querySelector(`[data-square="${shot.from}"] .board-cooldown`);
    const revealAt = BALLISTA_HIT_MS + (shot.victim ? BALLISTA_DESTRUCTION_MS : 280);
    const revealDuration = revealAt + BALLISTA_COOLDOWN_FADE_MS;
    const cooldownReveal = badge?.animate([
      {opacity:0,visibility:'hidden',offset:0},
      {opacity:0,visibility:'hidden',offset:revealAt/revealDuration,easing:'ease-out'},
      {opacity:1,visibility:'visible',offset:1},
    ],{duration:revealDuration,easing:'linear'});
    return () => { motion?.cancel(); shake?.cancel(); cooldownReveal?.cancel(); };
  }, [shot, flipped]);
  const boarding = [...playing].reverse().find(e=>e.skill==='trojan');
  useLayoutEffect(()=>{
    if(!boarding || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const slots=layer.current?.closest('.board')?.querySelectorAll('[data-square="'+boarding.from+'"] .trojan-passengers .filled');
    const slot=slots?.[slots.length-1];
    if(!slot)return;
    // The engine has already added the passenger. Reveal only its slot on arrival.
    const empty={fill:'none',stroke:'#899584',opacity:.5};
    const wait=slot.animate([empty,empty],{duration:TROJAN_ARRIVAL_MS});
    const pop=slot.animate([{transform:'scale(.85)'},{transform:'scale(1.24)'},{transform:'scale(1)'}],
      {duration:230,delay:TROJAN_ARRIVAL_MS,easing:'ease-out'});
    return ()=>{wait.cancel();pop.cancel()};
  },[boarding]);
  const cargo = [...playing].reverse().find(e=>e.skill==='deploy');
  useLayoutEffect(()=>{
    if(!cargo || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const board=layer.current?.closest('.board');
    const piece=board?.querySelector('[data-square="'+cargo.to+'"] .piece');
    const slot=board?.querySelector('[data-square="'+cargo.from+'"] .trojan-passengers .empty');
    // Keep the departing seat occupied until the ramp is fully extended.
    const filled={fill:'#ffe6a4',stroke:'#ffe6a4',opacity:1};
    const seat=slot?.animate([filled,filled],{duration:TROJAN_RAMP_MS});
    const motion=piece?.animate([{opacity:0},{opacity:0}],{duration:TROJAN_ARRIVAL_MS});
    return ()=>{seat?.cancel();motion?.cancel()};
  },[cargo]);
  const osiris = [...playing].reverse().find(e => e.skill === 'osiris');
  useLayoutEffect(() => {
    if (!osiris || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const square = layer.current?.closest('.board')?.querySelector(`[data-square="${osiris.to}"]`);
    // Translation and bottom clipping cancel out at the portal lip.
    const reveal = square?.querySelector('.piece')?.animate([
      {transform:'translateY(90%)', clipPath:'inset(0 0 100%)'},
      {transform:'translateY(0)', clipPath:'inset(0 0 10%)', offset:.92},
      {transform:'translateY(0)', clipPath:'inset(0 0 0%)'},
    ], {delay:210, duration:900, easing:'cubic-bezier(.36,0,.25,1)', fill:'backwards'});
    return () => reveal?.cancel();
  }, [osiris]);
  const charm = [...playing].reverse().find(e => e.skill === 'cleopatra');
  useLayoutEffect(() => {
    if (!charm || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The engine commits immediately; only delay the new appearance until impact.
    const square = layer.current?.closest('.board')?.querySelector(`[data-square="${charm.to}"]`);
    const swap = square?.querySelector('.piece')?.animate([{opacity:0},{opacity:0}], {duration:CHARM_HIT_MS});
    const hearts = square?.querySelector('.status-hearts')?.animate([{opacity:0},{opacity:1}], {
      delay:CHARM_HIT_MS+230, duration:300, fill:'backwards',
    });
    return () => { swap?.cancel(); hearts?.cancel(); };
  }, [charm]);
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = { game, count, flipped, state: game instanceof AbilityGame ? structuredClone(game.state) : null };
    if (old.game !== game || count < old.count) {
      timers.current.forEach(clearTimeout); timers.current.clear(); setPlaying([]); setAnnouncement(''); return;
    }
    if (!(game instanceof AbilityGame) || !old.state) return;
    const action = count===old.count+1 ? JSON.parse(game.history().at(-1)!) as AbilityAction : undefined;
    if(!action && (count!==0 || old.count!==0))return;
    const hits = action?.skill==='zeus' ? (game.history({verbose:true}).at(-1) as {targetSquares?: AbilityAction['to'][]})?.targetSquares : undefined;
    const passives = passiveVisuals(old.state,game.state,game.loadouts,action);
    const active = action ? skillEffects(action,old.state,game.state,hits) : [];
    for (const guard of passives) {
      if (guard.skill!=='legion' || !guard.blocked) continue;
      if (action?.skill==='zeus') {
        const lightning = active.find(e=>e.skill==='zeus');
        if (lightning) lightning.legionBlock = guard.to;
        guard.legionHitMs = ZEUS_HIT_MS + (hits?.length ?? 0)*135;
      } else if (action?.skill==='poseidon') {
        const direction = action.direction ?? 0;
        const index = direction<2 ? guard.to.charCodeAt(0)-97 : Number(guard.to[1])-1;
        guard.legionHitMs = ((direction%2 ? 7-index : index)+.5)*POSEIDON_WAVE_MS/8;
      } else guard.legionHitMs = MINOTAUR_HIT_MS;
    }
    const effects = [...active,...passives].map(effect => ({ ...effect, id: ++serial.current }));
    if (!effects.length) {
      if(action)setPlaying(current=>current.filter(e=>!(['glory','olympics'].includes(e.skill)&&action.from===e.to)));
      return;
    }

    setPlaying(current => [
      ...current.filter(e=>{
        if(e.skill==='pilum')return !effects.some(next=>next.skill==='pilum-end' && next.from===e.to);
        if(e.skill==='olympics'||e.skill==='glory')return action?.from!==e.to;
        return true;
      }),
      ...effects
    ].slice(-8));
    setAnnouncement(effects.map(e => e.skill === 'pilum-end' || e.skill === 'siege-end' || e.skill === 'vesta-out' ? labels[e.skill] : `${abilityNames[e.skill] ?? labels[e.skill] ?? '스킬'} 발동`).join(' · '));
    const timer = setTimeout(() => { setPlaying(current => current.filter(e => !effects.some(next => next.id === e.id))); timers.current.delete(timer); }, effects.some(e => e.skill === 'judgment') ? 1700 : effects.some(e => e.skill === 'geobukseon') ? 850 : effects.some(e => e.skill === 'ballista') ? BALLISTA_EFFECT_MS : effects.some(e => e.skill === 'guard-block'||e.skill==='legion'||e.skill==='shield'||e.skill==='olympics'||e.skill==='minotaur') ? 1700 : effects.some(e => ['anubis', 'hades'].includes(e.skill)) ? 2600 : effects.some(e => ['cleopatra', 'osiris', 'revive'].includes(e.skill)) ? 1900 : effects.some(e => e.skill === 'poseidon') ? POSEIDON_EFFECT_MS : effects.some(e=>e.skill==='roads'||e.skill==='twelve-tables') ? 1850 : 1250);
    timers.current.add(timer);
  }, [game, count, flipped, placement]);
  useLayoutEffect(() => () => { timers.current.forEach(clearTimeout); timers.current.clear(); }, []);
  const sprite = (p: NonNullable<SkillEffect['victim']>) => {
    const special = specialPieceVariant(p.type,game instanceof AbilityGame ? game.loadouts[p.owner].piece : undefined,p.lives,p.revived);
    return special ? `/pieces/special/${p.owner}-${special}.svg` : `/pieces/${civilizationAppearance[players[p.owner]]}/${p.owner}${p.type.toUpperCase()}.svg`;
  };
  return <>{playing.filter(effect => effect.skill === 'minotaur' || effect.skill === 'osiris').flatMap(effect => effect.squares.map(square => {
    const cell = layer.current?.closest('.board')?.querySelector(`[data-square="${square}"]`);
    if (!cell) return null;
    if (effect.skill === 'osiris') {
      return createPortal(<svg className="ground-fx-layer" viewBox="-50 -50 100 100" aria-hidden="true">
        <g transform="translate(0 34)">
          <g className="osiris-altar" stroke="#ffe096" strokeWidth="2">
            <ellipse rx="46" ry="12" fill="#134949"/>
            <ellipse rx="35" ry="7" fill="#102c39" stroke="#73ffe1"/>
          </g>
        </g>
      </svg>, cell, effect.id);
    }
    const point = boardPoint(square, flipped), origin = boardPoint(effect.from, flipped);
    return createPortal(<svg className="ground-fx-layer" viewBox={`${point.x-50} ${point.y-50} 100 100`} aria-hidden="true"><GroundFracture x={origin.x} y={origin.y}/></svg>, cell, `${effect.id}-${square}`);
  }))}
  {game instanceof AbilityGame && <PyramidBorders game={game} flipped={flipped} playing={playing}/>}
  <div ref={layer} className="skill-effects" aria-live="polite" aria-atomic="true">
    <span className="sr-only">{translateUi(announcement)}</span>
    <svg viewBox="0 0 800 800" aria-hidden="true" className="skill-fx-svg">
      {game instanceof AbilityGame && game.state.zones.filter(z=>z.kind==='siege').map(zone=>
        <SiegeWall key={zone.id} squares={zone.squares} flipped={flipped}
          phase={playing.some(e=>e.siegeId===zone.id)?'building':'standing'}/>)}
      {playing.map(e=><WorldEffect key={'world'+e.id} effect={e} flipped={flipped} pawn={e.victim?sprite(e.victim):undefined}/>)}
      {translateUi(playing.filter(effect => effect.skill !== 'minotaur' && effect.skill !== 'alesia').map(effect => <Effect key={effect.id} effect={effect} flipped={flipped} soulSrcs={effect.souls?.map(sprite)} ghostSrc={effect.victim?sprite(effect.victim):undefined} />))}
    </svg>
    {translateUi(playing.length > 0 && <div key={playing.at(-1)!.id} className="skill-fx-title" aria-hidden="true">{translateUi(abilityNames[playing.at(-1)!.skill] ?? labels[playing.at(-1)!.skill] ?? '스킬 발동')}</div>)}
  </div></>;
}
// Keep board recoil and the wave in the same screen-space direction.
function screenDirection(direction: number | undefined, flipped: boolean) {
  return (direction ?? 0) ^ (flipped ? 1 : 0);
}
function Effect({ effect: e, flipped, ghostSrc, soulSrcs }: { effect: SkillEffect; flipped: boolean; ghostSrc?: string; soulSrcs?: string[] }) {
  const from = boardPoint(e.from, flipped), to = impactPoint(e, flipped);
  if (e.skill === 'pilum' || e.skill === 'pilum-end') return <MarsStrike point={to} restore={e.skill==='pilum-end'}/>;
  if (['vesta','vesta-heir','vesta-out'].includes(e.skill)) return <VestaEffect effect={e} flipped={flipped}/>;
  if (e.skill === 'siege-end') return <SiegeWall squares={e.squares} flipped={flipped} phase="falling"/>;
  if (e.skill === 'geobukseon') {
    const length = Math.hypot(to.x-from.x,to.y-from.y);
    const angle = Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;
    const {run,impact} = chargeTiming(length);
    return <g style={{'--run':run+'ms','--windup':CHARGE_WINDUP+'ms','--impact':impact+'ms'} as CSSProperties}>
      <g transform={`translate(${to.x} ${to.y}) rotate(${angle})`}>
        <g className="ram-trail">
          {[-25,-15,0,15,25].map((y,i)=><line key={y} x1={-length*(i%2?.78:1)} y1={y} x2="-14" y2={y*.65}
            stroke={i%2?'#fff':'#9aeaff'} strokeWidth={i===2?11:3} pathLength="1"/>)}
        </g>
        <g transform="translate(46 0)" className="ram-strike">
          <ellipse className="ram-ring" rx="45" ry="80"/>
          <path className="ram-flash" d="M4 -98 L-8 -36 -48 -68 -24 -20 -99 -26 -37 0 -89 36 -20 21 -49 79 -7 33 4 100Z"/>
          {[-76,-54,-37,-20,-6,12,28,44,67,81].map((angle,i)=>
            <g key={angle} transform={`rotate(${angle})`}>
              <path className="ram-splinter" style={{'--reach':-(68+i%4*21)+'px'} as CSSProperties} d="M0 -3 L-26 0 0 3Z"/>
            </g>)}
        </g>
      </g>
      <ChargeContacts effect={e} flipped={flipped} victim={ghostSrc}/>
    </g>;
  }
  if (e.skill === 'ballista') return <BallistaShot blocked={e.blocked} from={from} to={to} victim={ghostSrc}/>;
  if (e.skill === 'guard-block') return <GuardBlock effect={e} flipped={flipped} attacker={ghostSrc}/>;
  if (e.skill==='shield' && e.shieldStyle==='sparta') return <SpartaBlock from={from} to={to} attacker={ghostSrc} dark={e.shieldOwner==='b'}/>;
  if (e.skill === 'shield') return <ShieldBreak x={to.x} y={to.y} dark={e.shieldOwner==='b'} roman={e.shieldStyle==='praetorian'}/>;
  if (e.skill === 'hades') return <HadesPortal souls={soulSrcs ?? []}/>;
  if (e.skill === 'osiris') return <OsirisReturn {...to}/>;
  if (e.skill === 'revive') return <MummyReturn {...to} square={e.to}/>;
  if (e.skill === 'anubis' || e.skill === 'judgment') return <>{e.squares.map(square => {
    const point = boardPoint(square, flipped);
    if (e.skill === 'judgment') return <JudgmentDeath key={square} {...point} src={ghostSrc}/>;
    return <g key={square} className="judgment-mark" transform={'translate('+point.x+' '+Math.max(20,point.y-52)+') scale(.73)'}>
      <JudgmentScales/>
    </g>;
  })}</>;
  if (e.skill === 'cleopatra') return <CharmFlight from={from} to={to} originalSrc={ghostSrc}/>;
  return null;
}

function OsirisReturn({x,y}:{x:number;y:number}) {
  const edge = x === 50 || x === 750;
  const crestY = y === 50 ? 73 : -68;
  return <g transform={`translate(${x} ${y})`} className="osiris-return">
    <g transform="translate(0 34)">
      <g className="osiris-altar" stroke="#ffe096" strokeWidth="2">
        <path d="M-46 0A46 12 0 0 0 46 0H35A35 7 0 0 1 -35 0Z" fill="#134949"/>
        <path d="M-35 0A35 7 0 0 0 35 0" fill="none" stroke="#73ffe1"/>
        <path d="M-45 0H-32M32 0H45M0 5L5 10 0 15 -5 10Z" fill="#ffda71"/>
      </g>
    </g>
    {Array.from({length:16},(_,i)=>
      <g key={i} transform={`translate(${(i%2?1:-1)*(20+i*7%25)} 32)`}>
        <path className="osiris-mote" style={{animationDelay:120+i*46+'ms'}}
          fill={i%3?'#fff5b4':'#78ffe1'} d="M0 -6L2 0 0 6 -2 0Z"/>
      </g>)}
    <g transform={`translate(0 ${crestY}) scale(${edge ? .62 : .87})`}>
      <g className="osiris-crest" stroke="#ffda7e" strokeLinejoin="round">
        {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
          <g className="osiris-wing" strokeWidth="2">
            {Array.from({length:5},(_,i)=><path key={i}
              transform={`rotate(${i*9} 9 0) scale(${1-i*.09} 1)`}
              fill={i%2?'#158b89':'#123f56'} d="M9 0Q22 -11 41 -10L76 -24Q64 -3 39 -2L9 6Z"/>)}
            <path fill="#196464" d="M6 -5Q18 -16 38 -11Q28 4 9 9Z"/>
          </g>
        </g>)}
        <circle r="16" strokeWidth="2" fill="#113c41"/>
        <path d="M0 0C-22 -25 22 -25 0 0V22M-11 0H11" strokeWidth="5" fill="none"/>
      </g>
    </g>
  </g>;
}

function MummyReturn({x,y,square}:{x:number;y:number;square:string}) {
  const root = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const piece = root.current?.closest('.board')?.querySelector(`[data-square="${square}"] .piece`);
    const rise = piece?.animate([
      {clipPath:'inset(0 0 100%)', transform:'translateY(50%)', opacity:0},
      {clipPath:'inset(0 0 100%)', transform:'translateY(50%)', opacity:0, offset:.2},
      {clipPath:'inset(0 0 0%)', transform:'translateY(-3%)', opacity:1, offset:.85},
      {clipPath:'inset(0 0 0%)', transform:'translateY(0)', opacity:1},
    ], {duration:640});
    return () => rise?.cancel();
  }, [square]);
  return <g ref={root} transform={`translate(${x} ${y})`} className="mummy-return">
    <g transform="translate(0 33)">
      <g className="mummy-sand">
        <path fill="#81512c" d="M-43 1Q-22 -8 0 -5Q26 -9 43 1Q6 13 -43 1Z"/>
        <path fill="#efb95f" d="M-46 2L-32 -5 -21 -3 -12 -6 7 0 20 -4 27 -3 39 -5 46 2Q5 12 -46 2Z"/>
        <path fill="#ffe6a0" d="M-37 2L-29 -2 -16 1 4 3 26 -1 36 2Q1 8 -37 2Z"/>
      </g>
      {Array.from({length:20},(_,i)=><path key={i} className="mummy-grain"
        fill={['#9b653a','#ffdf89','#dfa34d'][i%3]} d="M-3 0L0 -3 4 0 0 3Z"
        style={{'--dx':(i%2?1:-1)*(18+i*7%31)+'px','--dy':-(10+i*13%32)+'px',animationDelay:(100+i*21)+'ms'} as CSSProperties}/>)}
    </g>
    {[20,10,1,-9,-29].map((height,i)=>
      <g key={height} transform={`translate(0 ${height}) scale(${i%2?-1:1} 1) rotate(${i===4 ? -7 : 12}) scale(${[.84,.76,.82,.67,.67][i]} 1)`}>
        <g className="mummy-linen" style={{animationDelay:(210+i*62)+'ms'}} fill="none">
          {['#705039','#ffe9b7','#fff8dc'].map((stroke,j)=>
            <path key={stroke} stroke={stroke} strokeWidth={[11,8,2][j]} pathLength="100"
              d="M-68 5Q-51 -14 -31 -5C-8 7 11 4 25 -1S49 -13 67 -24"/>)}
        </g>
      </g>)}
  </g>;
}

function JudgmentScales() {
  return <g className="sentence-scale" stroke="#ffda87" strokeWidth="3" strokeLinejoin="round" fill="#291932">
    <path d="M-9 24L0 -16 9 24Z M-18 25H18"/>
    <g className="sentence-arm">
      <path d="M-57 -6L-48 -1Q0 -11 48 -1L57 -6 50 4H-50Z"/>
      {[-1,1].map(side=><g key={side} transform={'translate('+side*45+' 2)'}>
        <g className="sentence-pan">
          <path d="M-18 23L0 0 18 23Q0 45 -18 23Z" strokeWidth="2"/>
          {side===1 ? <path fill="#ed364d" stroke="#ffad86" strokeWidth="1.5" d="M0 23C-24 7 -8 0 0 9C8 0 24 7 0 23Z"/> :
            <path fill="#baffee" stroke="none" d="M-10 24L-7 18Q-9 6 10 3L6 11 1 13 5 13Q1 20 -5 19Z"/>}
          <path d="M-19 23H19" strokeLinecap="round"/>
        </g>
      </g>)}
    </g>
    <path fill="#b52242" d="M0 -10L9 0 0 10 -9 0Z"/>
  </g>;
}

function JudgmentDeath({x,y,src}:{x:number;y:number;src?:string}) {
  const below = y === 50;
  const offset = x === 50 ? 18 : x === 750 ? -18 : 0;
  return <g transform={'translate('+x+' '+y+')'} className="judgment-death">
    <circle className="sentence-shadow" r="48" fill="#260e24" fillOpacity=".42"/>
    {src && [-1,1].map(side => <image key={side} className="sentence-half" href={src}
      x="-43" y="-43" width="86" height="86" style={{'--side':side,
        clipPath:side===1?'inset(0 0 0 49.8%) fill-box':'inset(0 50% 0 0) fill-box'} as CSSProperties}/>)}
    <g transform={'translate('+offset+' '+(below?80:-79)+')'}>
      <JudgmentScales/>
    </g>
    <g transform={'translate(0 '+(below?-31:32)+')'}><g className="sentence-count">
      <rect x="-24" y="-12" width="48" height="24" rx="6" fill="#721b32" stroke="#ffcf83" strokeWidth="2"/>
      <text y="6" textAnchor="middle" fill="#fff3cf" fontSize="18" fontWeight="900">2/2</text>
    </g></g>
    <g transform={below?'rotate(180)':undefined}>
      <g className="sentence-strike">
        <path fill="#d32237" d="M0 -94L12 -8 0 58 -12 -8Z"/>
        <path fill="#fff6bb" d="M0 -96L4 -5 32 0 4 4 0 57 -4 4 -32 0 -4 -5Z"/>
      </g>
    </g>
    {Array.from({length:28},(_,i)=>{
      const side = i%2 ? 1 : -1;
      return <g key={i} transform={'translate('+side*(5+i%13)+' '+(i*17%58-29)+')'}>
        <path className="sentence-dust" fill={['#ffd681','#81223c','#ffab42','#392334'][i%4]}
          d="M-3 -5L4 -2 2 5 -4 2Z" style={{'--dx':side*(17+i*13%43)+'px','--dy':(i*19%68-43)+'px',animationDelay:(815+i%7*24)+'ms'} as CSSProperties}/>
      </g>;
    })}
  </g>;
}

// Each square clips this same field beneath its piece. Use the same contacts
// and clock as the fists so the cracks line up across tile boundaries.
function GroundFracture({x,y}:Point) {
  const id=useId();
  return <g transform={'translate('+x+' '+y+')'} className="ground-fracture" style={{'--hit':MINOTAUR_HIT_MS+'ms'} as CSSProperties}>
    {[-1,1].map(side=>{
      const {hitX,hitY}=slamContact(x,y,side);
      const clip=id+'-split-'+side;
      const start='M'+hitX+' '+hitY+'L';
      const rifts=side<0 ? [
        start+'-82 14 -75 -1 -103 -36 -99 -60 -136 -114 -95 -62 -98 -38 -67 -2 -73 12 -46 41Z',
        start+'-56 5 -40 -22 -64 -54 -53 -83 -72 -133 -49 -84 -59 -55 -32 -23 -46 8 -44 44Z',
        start+'-86 49 -99 35 -144 40 -100 39 -88 57 -53 58Z',
        start+'-76 76 -71 95 -113 135 -64 96 -67 77 -42 54Z',
        start+'-17 63 4 57 23 70 52 48 48 40 23 64 6 50 -15 54 -44 39Z'
      ] : [
        start+'72 15 64 -7 90 -45 83 -73 129 -130 88 -72 96 -44 72 -5 82 18 58 51Z',
        start+'32 13 40 -17 10 -53 21 -83 4 -142 25 -82 16 -54 48 -18 42 13 59 45Z',
        start+'83 41 110 58 145 41 110 63 86 50 54 57Z',
        start+'64 86 53 98 85 142 46 98 56 84 44 49Z',
        start+'23 78 24 99 -5 139 18 98 15 75 47 42Z'
      ];
      return <g key={side}>
        <defs><clipPath id={clip}><circle cx={hitX} cy={hitY} r="225" style={{transformOrigin:hitX+"px "+hitY+"px"}} className="ground-spread"/></clipPath></defs>
        <g clipPath={'url(#'+clip+')'}>
          <path className="ground-branches" d={side<0?
            'M-98 -37L-124 -30L-145 -48M-52 -81L-30 -90L-13 -121M-72 76L-104 82L-130 110M-46 6L-27 4L-11 -15':
            'M91 -44L118 -31L141 -58M14 -53L-10 -64L-18 -89M61 86L92 99L130 87M77 16L109 4L121 -16'}/>
          {rifts.map((d,i)=><path key={i} d={d} className="ground-rift"/>)}
          <g transform={'translate('+hitX+' '+hitY+')'}>
            <path fill="#302323" d="M-25 -5L-10 -13L9 -10L28 1L12 12L-11 9Z"/>
            <path className="ground-flash" d="M-26 -4L-9 -10L12 -7L23 1L8 6L-10 4Z"/>
          </g>
        </g>
      </g>;
    })}
  </g>;
}

function CharmFlight({from,to,originalSrc}:{from:{x:number;y:number};to:{x:number;y:number};originalSrc?:string}) {
  const dx = to.x-from.x, dy = to.y-from.y;
  const bend = Math.min(96, Math.hypot(dx,dy)*.32);
  const midX = (from.x+to.x)/2, midY = (from.y+to.y)/2;
  const cx = dx === 0 ? midX + (midX>400 ? -bend : bend) : midX;
  const cy = dx === 0 ? midY : midY + (midY<130 ? bend : -bend);
  const route = `M${from.x} ${from.y} Q${cx} ${cy} ${to.x} ${to.y}`;
  return <g className="charm-cast" style={{'--charm-hit':CHARM_HIT_MS+'ms'} as CSSProperties}>
    <g transform={`translate(${from.x} ${from.y+29})`}>
      <g className="charm-lotus" stroke="#ffdf91" strokeWidth="1.8">
        {[-68,68,-36,36,0].map(angle=>
          <g key={angle} transform={`rotate(${angle})`}>
            <path fill={angle===0?'#ff8baf':'#b62163'} d="M0 3Q-18 -9 0 -36Q18 -9 0 3Z"/>
            <path fill="#ffe2aa" stroke="none" d="M0 1L-2 -8 0 -21 2 -8Z"/>
          </g>)}
        <path fill="#17615f" d="M-25 -5Q0 3 25 -5Q0 17 -25 -5Z"/>
      </g>
    </g>
    <g transform={`translate(${to.x} ${to.y})`}>
      {originalSrc&&<image className="charm-original" href={originalSrc} x="-44" y="-44" width="88" height="88"/>}
      <path d={charmHeartPath} className="charm-bloom" fill="none" stroke="#ffe0a2" strokeWidth="2"/>
      {Array.from({length:10},(_,i)=>
        <g key={i} transform={`rotate(${i*36+18})`}>
          <path className="charm-petal" fill={i%2?'#ff9bb9':'#bd2665'} stroke="#ffdda0" strokeWidth="1.4"
            d="M0 0Q-12 -9 1 -21Q10 -7 0 0Z" style={{animationDelay:(CHARM_HIT_MS+i%3*36)+'ms'}}/>
        </g>)}
    </g>
    <g className="charm-flight">
      <path d={route} className="charm-trail" pathLength="100" stroke="#c72c69" strokeWidth="7"/>
      <path d={route} className="charm-trail" pathLength="100" stroke="#ffde9e" strokeWidth="2"/>
      <g className="charm-gem" style={{offsetPath:`path('${route}')`}}>
        <g className="charm-heart"><CharmHeart/></g>
      </g>
    </g>
  </g>;
}

function HadesPortal({souls}:{souls:string[]}) {
  return <g className="hades-scene">
    <rect className="hades-dim" width="800" height="800"/>
    <g transform="translate(400 400)">
      <UnderworldGate/>
      {souls.map((src,i)=><g key={i} className="hades-soul" style={{'--soul-x':`${(i-1)*184}px`,'--soul-y':`${i===1?135:45}px`,animationDelay:`${310+i*110}ms`} as CSSProperties}><image href={src} x="-40" y="-40" width="80" height="80"/></g>)}
      {[0,1,2,3,4,5].map(i=><path key={i} className="hades-ember" d="M0 8Q-10 0 0 -15Q10 0 0 8" style={{'--ember-x':`${(i-2.5)*35}px`,animationDelay:`${510+i*98}ms`} as CSSProperties}/>)}
      <UnderworldSeal/>
    </g>
  </g>;
}

function SpartanShield({dark}:{dark:boolean}){
  return <><ellipse rx="17" ry="18.5" fill={dark?'#7fb6b0':'#2f6f7e'} stroke={dark?'#173f4a':'#2f6f7e'} strokeWidth="2.1"/><path d="M-9 8L0 -10 9 8" fill="none" stroke="#d9b98c" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round"/></>;
}

function ShieldBreak({x,y,dark,roman=false}:{x:number;y:number;dark:boolean;roman?:boolean}) {
  const id=useId().replace(/:/g,'');
  const shards=[
    {d:'M-23 -24H1L-4 -8 3 -2 -6 3 -23 -2Z',x:-15,y:13,r:-32},
    {d:'M1 -24H23V-2L8 5 3 -2 -4 -8Z',x:16,y:10,r:38},
    {d:'M-23 -2L-6 3 3 -2 -1 10 4 25H-23Z',x:-10,y:23,r:-20},
    {d:'M3 -2L8 5 23 -2V25H4L-1 10Z',x:12,y:25,r:28},
  ];
  return <g transform={"translate("+x+" "+y+") scale(1.75)"}>
    {!roman&&<g className="sparta-intact"><SpartanShield dark={dark}/></g>}
    <defs>{shards.map((s,i)=><clipPath key={i} id={`${id}-shield-${i}`}><path d={s.d}/></clipPath>)}</defs>
    {shards.map((s,i)=><g key={i} className="sparta-shield-shard" style={{'--shield-x':`${s.x}px`,'--shield-y':`${s.y}px`,'--shield-r':`${s.r}deg`} as CSSProperties}><g clipPath={`url(#${id}-shield-${i})`}>{roman?<><path d="M-15 -18Q0 -23 15 -18V17Q0 23 -15 17Z" fill={dark?'#730F17':'#A11111'} stroke="#79302D" strokeWidth="2.1"/><path d="M0 -17V17M-11 0H11M-9 -12L9 12M9 -12L-9 12" stroke="#C8A758" strokeWidth="2.5"/></>:<SpartanShield dark={dark}/>}</g></g>)}
    <path className="sparta-shield-crack" d="M1 -18L-4 -8 3 -2 -1 10 3 18 M3 -2L-6 3 -17 -1 M3 -2L8 5 17 0"/>
  </g>;
}

function GuardBlock({effect,flipped,attacker}:{effect:SkillEffect;flipped:boolean;attacker?:string}) {
  const a=boardPoint(effect.from,flipped),k=boardPoint(effect.to,flipped),g=boardPoint(effect.squares[0],flipped);
  const length=Math.hypot(k.x-a.x,k.y-a.y),ux=(k.x-a.x)/length,uy=(k.y-a.y)/length;
  const hit={x:k.x-ux*30,y:k.y-uy*30};
  return <g className="guard-block-fx">
    <g transform={`translate(${k.x} ${k.y})`}><g className="guard-target"><circle r="39"/><path d="M-47 0H-29M29 0H47M0 -47V-29M0 29V47"/></g></g>
    {attacker&&<g transform={`translate(${a.x} ${a.y})`}><g className="guard-attacker" style={{'--lunge-x':`${hit.x-a.x}px`,'--lunge-y':`${hit.y-a.y}px`} as CSSProperties}><image href={attacker} x="-43" y="-43" width="86" height="86"/></g></g>}
    <g transform={`translate(${hit.x} ${hit.y})`}><g className="guard-intercept" style={{'--guard-x':`${g.x-hit.x}px`,'--guard-y':`${g.y-hit.y}px`} as CSSProperties}><ShieldBreak x={0} y={0} dark={effect.shieldOwner==='b'} roman/></g><circle className="guard-impact-ring" r="32"/>{Array.from({length:8},(_,i)=><g key={i} transform={`rotate(${i*45})`}><path className="guard-impact-spark" d="M0 -22L0 -57"/></g>)}</g>
    <g transform={`translate(${k.x} ${Math.max(28,k.y-43)})`}><text className="guard-protected" textAnchor="middle">{translateUi('보호됨')}</text></g>
  </g>;
}

function SpartaBlock({from,to,attacker,dark}:{from:Point;to:Point;attacker?:string;dark:boolean}){
  const length=Math.hypot(to.x-from.x,to.y-from.y)||1;
  const ux=(to.x-from.x)/length,uy=(to.y-from.y)/length;
  const contact={x:to.x-ux*28,y:to.y-uy*28};
  const travel={'--lunge-x':contact.x-from.x-ux*36+'px','--lunge-y':contact.y-from.y-uy*36+'px'} as CSSProperties;
  // The held shield is centered on (36,64) in the sprite, drawn at 88% of a square.
  const lift={
    '--held-x':to.x-contact.x+(36-49.5)*.88+'px',
    '--held-y':to.y-contact.y+(64-46.5)*.88+'px',
    '--block-hit':(attacker?450:BALLISTA_HIT_MS)+'ms'
  } as CSSProperties;
  return <g style={lift} className={attacker?'sparta-parry':'sparta-projectile'}>
    {attacker&&<g transform={'translate('+from.x+' '+from.y+')'}>
      <g className="guard-attacker" style={travel}><image href={attacker} x="-43" y="-43" width="86" height="86"/></g>
    </g>}
    <g transform={'translate('+contact.x+' '+contact.y+')'}>
      <g className="sparta-lift"><ShieldBreak x={0} y={0} dark={dark}/></g>
      {attacker&&<>
        <circle className="guard-impact-ring" r="31"/>
        {Array.from({length:10},(_,i)=><g key={i} transform={'rotate('+36*i+')'}><path className="guard-impact-spark" d="M0 -21V-54"/></g>)}
      </>}
    </g>
  </g>;
}
