import { answersQuestion } from './passiveVisuals';
import type { AbilityGame } from './AbilityGame';
export const HADES_EFFECT_MS = 2600;
export const HADES_CLOSE_MS = 1930;
export const POSEIDON_RISE_MS = 180;
export const POSEIDON_WAVE_MS = 640;
export const POSEIDON_WALL_MS = POSEIDON_RISE_MS + POSEIDON_WAVE_MS;
export const POSEIDON_RETURN_MS = 380;
export const POSEIDON_EFFECT_MS = POSEIDON_WALL_MS + POSEIDON_RETURN_MS + 100;

export const CHARGE_WINDUP = 125;
export function chargeTiming(length: number) {
  const run = 105 + length * .22;
  return {run, impact:CHARGE_WINDUP + run};
}
export const ROAD_TILE_MS = 150;
export const roadDelayMs = (step:number) => step*104;
export const roadHitMs = (step:number) => roadDelayMs(step)+ROAD_TILE_MS*.4;
export const ROAD_LEAP_MS = 460;
export const NILE_TRAVEL_MS = 480;
export const SPHINX_HIT_MS = 400;
export const BALLISTA_LAUNCH_MS = 800;
export const BALLISTA_HIT_MS = BALLISTA_LAUNCH_MS + 260;
export const BALLISTA_DESTRUCTION_MS = 700;
export const BALLISTA_COOLDOWN_FADE_MS = 420;
export const BALLISTA_EFFECT_MS = BALLISTA_HIT_MS + BALLISTA_DESTRUCTION_MS + BALLISTA_COOLDOWN_FADE_MS + 40;


export const MARS_HIT_MS = 480;
export const MARS_RESTORE_MS = 800;

// Start the push when the wave reaches the near edge of the piece.
export function wavePushDelay(from:string,to:string){
  const horizontal = from[1]===to[1];
  const index = horizontal ? from.charCodeAt(0)-97 : Number(from[1])-1;
  const increasing = horizontal ? from[0]<to[0] : from[1]<to[1];
  return (increasing ? index : 7-index)*POSEIDON_WAVE_MS/8;
}

export const ZEUS_HIT_MS = 240;
export const zeusHitMs = (index:number) => ZEUS_HIT_MS + index*205;
export const ZEUS_EFFECT_MS = zeusHitMs(3)+450;
export const MINOTAUR_HIT_MS = 410;

export const TROJAN_RAMP_MS = 160;
export const TROJAN_TRAVEL_MS = 440;
export const TROJAN_ARRIVAL_MS = TROJAN_RAMP_MS + TROJAN_TRAVEL_MS;
export const TROJAN_READY_MS = TROJAN_ARRIVAL_MS + 230;

// Allow visual feedback to finish before a local flip or an untimed AI reply.
export function greekActionDuration(game:AbilityGame,ply:number){
  const {before,action}=game.analysisStep(ply);
  if(action.skill==="trojan" || action.skill==="deploy")return TROJAN_READY_MS;
  if(action.skill==="hades")return HADES_EFFECT_MS+200;
  if(action.skill==="poseidon")return POSEIDON_EFFECT_MS+120;
  if(action.skill==="zeus")return ZEUS_EFFECT_MS;
  if(action.skill==="minotaur")return 1520;
  if(action.skill==="vesta-heir")return 990;
  if(action.kind!=="move")return 0;
  const pieces=Object.values(before.pieces);
  const target=pieces.find(p=>p.square===action.to);
  if(target?.type==="k" && game.loadouts[target.owner].passive==="democracy" && !game.state.pieces[target.id].square)return 1540;
  if(target?.type==="p" && target.lives>game.state.pieces[target.id].lives)return 1450;
  const mover=pieces.find(p=>p.square===action.from);
  if(mover && answersQuestion(before,game.state,game.loadouts,mover,target))return 1200;
  if(mover && game.state.pieces[mover.id].glory!==mover.glory)return mover.glory===2?1300:1000;
  if(action.promotion)return 760;
  if(mover && game.state.pieces[mover.id].question && !mover.question)return 760;
  return 0;
}
