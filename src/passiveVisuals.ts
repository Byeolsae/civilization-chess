import type { Square } from 'chess.js';
import type { AbilityGame, AbilityAction } from './AbilityGame';
import type { SkillEffect } from './skillEffectEvents';

type State = AbilityGame['state'];
export function passiveVisuals(before:State, after:State, loadouts:AbilityGame['loadouts'], action?:AbilityAction) {
  const events:SkillEffect[]=[];
  function emit(skill:string,to:Square,from=to,squares=[to]){
    events.push({skill,from,to,squares});
  }
  for(const side of ['w','b'] as const){
    if(after.laws?.[side] && !before.laws?.[side]) emit('twelve-tables','d4');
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
      const dx=action.to.charCodeAt(0)-action.from.charCodeAt(0),dy=Number(action.to[1])-Number(action.from[1]);
      const crossed=units.some(p=>{
        if(!p.square||p.owner!==mover.owner)return false;
        const x=p.square.charCodeAt(0)-action.from.charCodeAt(0),y=Number(p.square[1])-Number(action.from[1]);
        return dx*y===dy*x && x*dx+y*dy>0 && x*x+y*y<dx*dx+dy*dy;
      });
      if(crossed)emit('roads',action.to,action.from);
    }
    if(target?.question?.owner===mover.owner && target.question.until===before.turns[mover.owner] && passive==='philosophy' && !after.pieces[target.id].square)
      emit('answer',action.to);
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
    if(next.legionSpent && !p.legionSpent)emit('legion',next.square);
  }
  if(formation.length)emit('legion',formation[0],formation[0],formation);
  return events;
}
