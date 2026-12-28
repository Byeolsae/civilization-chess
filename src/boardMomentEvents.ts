import type { Color, Move, Square } from 'chess.js';
import { effectActive } from './abilityState';
import type { SkillEffect } from './skillEffectEvents';

import type { AbilityGame } from './AbilityGame';
type AbilityState = AbilityGame['state'];
type Sprite = NonNullable<SkillEffect['victim']>;
export type Moment =
  | { kind:'capture'; at:Square; piece:Sprite }
  | { kind:'promotion'; at:Square; from:Square; piece:Sprite }
  | { kind:'shock'|'stun'; at:Square };

// Only replay ordinary moves here. Skills own their victims and their impact timing.
export function boardMoments(move:Move, before:AbilityState|null, after:AbilityState|null, viewer:Color){
  const events:Moment[]=[];
  const visible=(s:Square)=>!after || !after.stormUntil[viewer] || after.stormUntil[viewer]<after.turns[viewer]
    || (viewer==='w'?Number(s[1])<5:Number(s[1])>4);
  if(before && after){
    for(const old of Object.values(before.pieces)){
      const next=after.pieces[old.id];
      if(!old.square || !next?.square || !visible(next.square))continue;
      for(const kind of ['shock','stun'] as const){
        if(effectActive(before,old,kind) && !effectActive(after,next,kind))events.push({kind,at:next.square});
      }
    }
  }
  if(move.flags.includes('s'))return events;
  const units=before?Object.values(before.pieces):[];
  const at:Square=move.flags.includes('e')?`${move.to[0]}${move.from[1]}` as Square:move.to;
  const victim=units.find(p=>p.square===at);
  const mover=units.find(p=>p.square===move.from);
  if(visible(at) && (move.captured || move.flags.includes('e'))){
    if(victim && after && !after.pieces[victim.id]?.square && victim.owner!==move.color && !after.duel){
      events.push({kind:'capture',at,piece:victim});
    }else if(!before && move.captured){
      events.push({kind:'capture',at,piece:{owner:move.color==='w'?'b':'w',type:move.captured,lives:1,revived:false}});
    }
  }
  if(move.promotion && visible(move.to) && visible(move.from) && (!after || (mover && after.pieces[mover.id]?.type===move.promotion))){
    events.push({kind:'promotion',from:move.from,at:move.to,piece:mover??{owner:move.color,type:'p',lives:1,revived:false}});
  }
  return events;
}
