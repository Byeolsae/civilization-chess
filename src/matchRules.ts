import { confirmPick, draftSteps, optionsAt, skills } from './draft.js';
import type { Civilization } from './civilizations.js';

export const minutes = [0,1,3,5,10];
export const increments = [0,1,2,3,5,10];
export type Rules = { minutes:number; increment:number; draft:'standard'|'ban'|'random' };
export const standard:Rules = { minutes:0, increment:0, draft:'standard' };
export function validRules(value:unknown):value is Rules {
  const r=value as Rules;
  return !!r && minutes.includes(r.minutes) && increments.includes(r.increment)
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
export function bannedForPick(bans:string[], index:number) {
  return index < 2 ? bans[1-index] : undefined;
}
