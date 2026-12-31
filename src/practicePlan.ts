import type { AbilityAction, AbilityGame, PassivePlacement } from './AbilityGame';
import { createSkillScenario } from './skillScenarios';

// Run the demonstration on its own board. One caption can span several moves.
export function practicePlan(id: string) {
  const scenario = createSkillScenario(id);
  if (!scenario) return null;
  const {game,steps} = scenario;
  for (const step of steps) step.run(game);
  const {actions,placements} = game.save();
  return {actions, placement:placements?.w};
}

function sameAction(a:AbilityAction, b:AbilityAction) {
  if (a.kind!==b.kind || a.skill!==b.skill) return false;
  if (a.skill==='anubis' || a.skill==='hades')
    return a.id?.split(',').sort().join(',')===b.id?.split(',').sort().join(',');
  return a.from===b.from && a.to===b.to && a.direction===b.direction &&
    a.promotion===b.promotion && a.quiz===b.quiz && a.id===b.id;
}

function samePlacement(id:string, a:PassivePlacement, b:PassivePlacement) {
  if (a.law) return a.law===b.law;
  if (!a.square || !b.square) return false;
  if (id==='roads') return a.axis===b.axis && a.square[a.axis==='row'?1:0]===b.square[a.axis==='row'?1:0];
  return a.square===b.square;
}

export function practiceProgress(id:string, plan:ReturnType<typeof practicePlan>, game:AbilityGame) {
  if (!plan) return null;
  const {actions,placements}=game.save();
  const total=plan.actions.length+Number(!!plan.placement);
  if (plan.placement) {
    if (!placements?.w) return {total,index:0,placement:plan.placement};
    if (!samePlacement(id,plan.placement,placements.w)) return null;
  }
  if (!plan.actions.every((a,i)=>!actions[i] || sameAction(a,actions[i]))) return null;
  const index=Math.min(total,actions.length+Number(!!plan.placement));
  return {total,index,action:plan.actions[actions.length]};
}
