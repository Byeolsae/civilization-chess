import type { Square } from 'chess.js';
import type { AbilityGame, AbilityAction } from './AbilityGame';
import type { SkillEffect } from './skillEffectEvents';

type State = AbilityGame['state'];
export function answersQuestion(before:State, after:State, loadouts:AbilityGame['loadouts'],
  mover:State['pieces'][string], target:State['pieces'][string] | undefined){
  return target?.question?.owner===mover.owner && target.question.until===before.turns[mover.owner]
    && loadouts[mover.owner].passive==='philosophy' && !after.pieces[target.id].square
    && after.pieces[mover.id].square===target.square;
}

// Midpoint offset in board units. Bend inward on the outer ranks and files.
export function roadArc(a:{x:number;y:number},b:{x:number;y:number}){
  if (a.x === b.x) return {x:a.x<400?52:-52,y:0};
  return {x:0,y:a.y===50 && b.y===50?48:-48};
}
export function crossesOnRoad(from:Square,to:Square,via:Square|null) {
  if(!via) return false;
  const dx=to.charCodeAt(0)-from.charCodeAt(0), dy=Number(to[1])-Number(from[1]);
  const x=via.charCodeAt(0)-from.charCodeAt(0), y=Number(via[1])-Number(from[1]);
  return dx*y===dy*x && x*dx+y*dy>0 && x*x+y*y<dx*dx+dy*dy;
}
export function passiveVisuals(before:State, after:State, loadouts:AbilityGame['loadouts'], action?:AbilityAction) {
  const events:SkillEffect[]=[];
  if(action?.kind==='duel-timeout' && before.duel){
    const d=before.duel;
    const loser=before.pieces[before.turn===d.initiator?d.attacker:d.defender];
    events.push({skill:'duel-timeout',from:action.from,to:action.to,squares:[action.to],
      victim:{type:loser.type,owner:loser.owner,lives:loser.lives,revived:loser.revived}});
  }
  function emit(skill:string,to:Square,from=to,squares=[to]){
    events.push({skill,from,to,squares});
  }
  for(const side of ['w','b'] as const){
    const law = after.laws?.[side];
    if(law && !before.laws?.[side]) events.push({skill:'twelve-tables',law,from:'d4',to:'d4',squares:['d4']});
  }
  for(const zone of after.zones){
    if((zone.kind==='pyramid'||zone.kind==='road')&&!before.zones.some(z=>z.id===zone.id))
      emit(zone.kind==='road'?'roads':'pyramid',zone.center,zone.center,zone.squares);
  }
  if(!action) return events;
  const units=Object.values(before.pieces);
  const mover=units.find(p=>p.square===action.from);
  const target=units.find(p=>p.square===action.to);
  if(action.kind==='move' && mover && after.pieces[mover.id]?.square===action.to){
    const passive=loadouts[mover.owner].passive;
    if(passive==='nile' && mover.type==='p' && action.from[1]===action.to[1])
      emit('nile',action.to,action.from);
    if(passive==='roads' && 'rbq'.includes(mover.type) && before.zones.some(z=>z.kind==='road'&&z.owner===mover.owner&&z.squares.includes(action.to))){
      const crossed=units.some(p=>p.owner===mover.owner && crossesOnRoad(action.from,action.to,p.square));
      if(crossed)emit('roads',action.to,action.from);
    }
    if(answersQuestion(before,after,loadouts,mover,target))
      events.push({skill:'answer',from:action.from,to:action.to,squares:[action.to],
        cooldownReduced:after.pieces[mover.id].cooldownUntil < mover.cooldownUntil});
  }
  const formation:Square[]=[];
  for(const p of units){
    const next=after.pieces[p.id];
    if(!next||!p.square)continue;
    if(p.type==='k' && !next.square && loadouts[p.owner].passive==='democracy'){
      const citizens=Object.values(after.pieces).filter(q=>q.square && q.type==='p' && q.owner===p.owner).map(q=>q.square!);
      if(citizens.length)emit('democracy',p.square,p.square,citizens);
    }
    if(!next.square)continue;
    if(next.glory!==p.glory)emit(next.glory?'glory':'olympics',next.square);
    if(next.question && next.question.until!==p.question?.until)emit('philosophy',next.square);
    if(next.legion && !p.legion)formation.push(next.square);
    if(next.legionSpent && !p.legionSpent)events.push({skill:'legion',from:action.from,to:next.square,squares:[next.square],blocked:true});
  }
  if(formation.length)emit('legion',formation[0],formation[0],formation);
  return events;
}
