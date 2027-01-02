import { tierIndex, tiers, tierStep } from './rank';

export type RankResult = { points:number; change:number };
export const revealAt=1550;
export const finishAt=2650;

// One settlement changes less than a full tier. Hold at the boundary while
// the old emblem exits, then carry any remaining points into the new tier.
export function rankFrame({points,change}:RankResult, elapsed:number){
  const start=points-change;
  const from=tierIndex(start), to=tierIndex(points);
  const crossing=from!==to;
  const boundary=Math.max(from,to)*tierStep;
  const revealed=crossing && elapsed>=revealAt;
  const index=revealed?to:from;
  const tween=(a:number,b:number,delay:number,duration:number)=>{
    const t=Math.max(0,Math.min(1,(elapsed-delay)/duration));
    return a+(b-a)*t*t*(3-2*t);
  };
  const value=!crossing?tween(start,points,650,1100)
    :revealed?tween(boundary,points,1900,finishAt-1900)
    :tween(start,boundary,650,700);
  const fill=index===tiers.length-1?1:(value-index*tierStep)/tierStep;
  return {index,fill,display:Math.round(value),revealed,
    exiting:crossing && elapsed>=1350 && !revealed,
    direction:to>from?'up':to<from?'down':'same'};
}
