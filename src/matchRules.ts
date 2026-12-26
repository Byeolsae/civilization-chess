import { confirmPick, draftSteps, optionsAt, skills } from './draft.js';
import type { Civilization } from './civilizations.js';

export const minutes = [0,1,3,5,10];
export const increments = [0,1,2,3,5,10];
export const banCounts = [1,2,3,4,5];
export type Rules = { banScope?:'opponent'|'global'; banCount?:number; minutes:number; increment:number; draft:'standard'|'ban'|'random' };
export const standard:Rules = { minutes:0, increment:0, draft:'standard' };
export function validRules(value:unknown):value is Rules {
  const r=value as Rules;
  return !!r && (r.banScope===undefined || r.banScope==='opponent' || r.banScope==='global')
    && (r.banCount===undefined || banCounts.includes(r.banCount)) && minutes.includes(r.minutes) && increments.includes(r.increment)
    && (!!r.minutes || !r.increment) && ['standard','ban','random'].includes(r.draft);
}
export const playable = optionsAt([]).filter(id=>Object.values(skills[id as Civilization]).every(group=>group.some(card=>!card.pending)));
export function randomDraft(random=Math.random){
  let picks:string[]=[];
  while(picks.length<draftSteps.length){
    const {category,color}=draftSteps[picks.length];
    const pool=category==='civilization'?playable:skills[picks[color==='w'?0:1] as Civilization][category].filter(card=>!card.pending).map(card=>card.id);
    picks=confirmPick(picks,pool[Math.floor(random()*pool.length)]);
  }
  return picks;
}
// Bans alternate from white. Missing scope keeps the original opponent-only rules.
export function bansBySeat(bans:string[], seat:number) {
  return bans.filter((_,index)=>index%2===seat);
}
export function unavailableBans(bans:string[], rules?:Rules) {
  return rules?.banScope==='global' ? bans : bansBySeat(bans,bans.length%2);
}
export function bannedForPick(bans:string[], index:number, rules?:Rules) {
  if(index>=2)return [];
  return rules?.banScope==='global' ? bans : bansBySeat(bans,1-index);
}
