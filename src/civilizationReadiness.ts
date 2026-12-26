import type { Difficulty } from './matchSettings';
import { expertLevel } from './aiProfiles';
import { skills,optionsAt,draftSteps } from './draft';
import type { Civilization } from './civilizations';
export type CivilizationReadiness = 'ready' | 'progress' | 'pending';
export function civilizationReadiness(id:Civilization):CivilizationReadiness {
  if(['korea','aztec','rome','qing','sengoku','edo','ming','goryeo'].includes(id))return 'progress';
  const cards=Object.values(skills[id]).flat();
  const available=cards.filter(card=>!card.pending).length;
  return cards.length>0&&available===cards.length ? 'ready' : 'pending';
}
export const readinessLabels = {ready:'스킬 구현',progress:'스킬 구현 중',pending:'스킬 준비 중'} as const;
// Reserve 90% of civilization picks for factions with playable skills.
export function chooseAiDraftPick(picks:string[],random= Math.random, difficulty: Difficulty = 'normal', banned:string[]=[]):string|undefined {
  const options=optionsAt(picks).filter(id=>!banned.includes(id)),step=draftSteps[picks.length];if(!options.length||!step)return undefined;
  let r=Math.max(0,Math.min(.999999999,random()));let pool=options;
  if(step.category==='civilization'){
    if(expertLevel(difficulty)){
      const equipped = options.filter(id => Object.values(skills[id as Civilization]).every(group=>group.some(card=>!card.pending)));
      if(equipped.length) return equipped[Math.floor(r*equipped.length)];
    }
    const ready=options.filter(id=>civilizationReadiness(id as Civilization)==='ready');
    const pending=options.filter(id=>civilizationReadiness(id as Civilization)!=='ready');
    if(ready.length&&pending.length){pool=r<.9?ready:pending;r=r<.9?r/.9:(r-.9)/.1;}else pool=ready.length?ready:pending;
  }else{
    const civ=picks[step.color==='w'?0:1] as Civilization;
    const available=skills[civ][step.category].filter(card=>!card.pending).map(card=>card.id);
    if(available.length)pool=available;
    if(expertLevel(difficulty)){
      // Counters use only the opponent's revealed picks.
      const enemy = step.color==='w' ? 1 : 0;
      const counters = picks[enemy]==='greece' ? ['pyramid','legion'] : [];
      if(picks[enemy+2]==='democracy') counters.push('ballista','cleopatra');
      if(picks[enemy+4]==='anubis') counters.push('sparta','mummy');
      const preferred = [...counters,'democracy','pyramid','twelve-tables','zeus','anubis','pilum','sparta','mummy','ballista']
        .find(skill=>pool.includes(skill));
      if(preferred && r < (difficulty==='deity' ? .85 : difficulty==='immortal' ? .65 : .45)) return preferred;
    }
  }
  return pool[Math.min(pool.length-1,Math.floor(r*pool.length))];
}
