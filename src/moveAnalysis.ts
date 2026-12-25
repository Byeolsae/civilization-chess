import { Chess, type Move, type Color } from 'chess.js';
import { AbilityGame, type AbilityAction } from './AbilityGame';
import { effectActive } from './abilityState';
import { evaluate } from './ai';
import { score } from './abilityAi';

export type Grade = 'brilliant' | 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' | 'forced';
export type Assessment = {
  grade: Grade;
  best: string;
  candidate: AbilityAction | string;
  reply?: string;
  continuation: string[];
  limited: boolean;
  loss: number;
  white: number;
  mate: boolean;
  gap: number;
};
export type AnalysisRequest = ReturnType<AbilityGame['analysisStep']>
  | { san: string; reset?: { initial: string; prefix: string[] } };
type Choice = Move | AbilityAction;

export function gradeMove(loss: number, gap: number, count: number): Grade {
  if (count === 1) return 'forced';
  if (loss === 0 && gap >= 150) return 'brilliant';
  if (loss === 0) return 'best';
  if (loss < 50) return 'good';
  if (loss < 100) return 'inaccuracy';
  if (loss < 250) return 'mistake';
  return 'blunder';
}

const MATE = 100000;
const material = {p:100,n:320,b:330,r:500,q:900,k:0};
type Line = { value: number; moves: string[] };
type Option = Choice | string;

function priority(game: Chess, action: Option) {
  if (typeof action === 'string') {
    return action.endsWith('#') ? 10000 : action.includes('=') ? 900 :
      action.includes('x') ? 500 : action.endsWith('+') ? 350 : 0;
  }
  if ('san' in action) return priority(game, action.san);
  const target = game.get(action.to);
  if (action.kind === 'move') {
    if (action.promotion) return 900;
    if (target) return material[target.type];
    if (game instanceof AbilityGame && game.state.ep===action.to && game.get(action.from)?.type==='p') return 100;
  }
  if (action.kind === 'duel' && game instanceof AbilityGame && game.state.duel) {
    return Object.values(game.state.duel.positions).includes(action.to) ? 1000 : 0;
  }
  if (action.skill==='ballista') return target ? material[target.type] : 0;
  if (action.kind==='skill') return action.skill==='zeus' || action.skill==='set' ? 45 : 10;
  return 0;
}

function positionScore(game: Chess, color: Color) {
  if (!(game instanceof AbilityGame)) return evaluate(game) * (game.turn()===color ? 1 : -1);
  let result = score(game,color);
  if (Math.abs(result)>=90000) return result;
  // A transient check is not worth more than a pawn. Value the duration of
  // disabling effects and the piece affected, rather than a flat cost per icon.
  if (!game.state.duel && game.isCheck()) result += game.turn()===color ? 105 : -105;
  for (const piece of game.units()) {
    if (!piece.square) continue;
    const sign = piece.owner===color ? 1 : -1;
    const worth = material[piece.type];
    const turns = game.state.turns[piece.owner];
    let penalty = 0;
    for (const effect of ['stun','shock','disarm'] as const) {
      if (!effectActive(game.state,piece,effect)) continue;
      const duration = Math.min(3, piece.effects[effect]! - turns + 1);
      penalty = Math.max(penalty, (effect==='disarm' ? .05 : .12)*duration*worth);
    }
    result += sign * (25*Object.keys(piece.effects).length - penalty);
    if (piece.charmed) result -= sign * worth * 1.4;
    if (piece.cooldownUntil > turns) result -= sign * Math.min(30, 6*(piece.cooldownUntil-turns));
  }
  for (const side of ['w','b'] as const) {
    if (game.state.activeUsed[side]) result -= side===color ? 45 : -45;
  }
  return result;
}

function explore<T>(game: Chess, action: Option, inspect: (move: Move)=>T, exchangesOnly=false) {
  if (game instanceof AbilityGame && typeof action !== 'string' && 'kind' in action)
    return game.explore(action, inspect, exchangesOnly);
  const move = game.move(action);
  try { return inspect(move); } finally { game.undo(); }
}

function sameMove(a: Choice,b: Choice) {
  if ('san' in a || 'san' in b) return 'san' in a && 'san' in b && a.san===b.san;
  return a.kind===b.kind && a.from===b.from && a.to===b.to && a.promotion===b.promotion
    && a.skill===b.skill && a.id===b.id && a.direction===b.direction;
}

// Include all ordinary moves. Sample large target groups separately so that
// one skill with hundreds of combinations cannot crowd out every other move.
function candidates(game: Chess, actions: Option[], perSkill: number) {
  const totals = new Map<string,number>();
  const counts = new Map<string,number>();
  for (const action of actions) {
    if (typeof action !== 'string' && 'skill' in action && action.skill)
      totals.set(action.skill,(totals.get(action.skill) ?? 0)+1);
  }
  return actions.map(action=>({action,rank:priority(game,action)}))
    .sort((a,b)=>b.rank-a.rank).filter(({action,rank})=>{
      if (rank>=100 || typeof action==='string' || !('skill' in action) || !action.skill) return true;
      const count = counts.get(action.skill) ?? 0;
      counts.set(action.skill,count+1);
      // Spread samples across the whole board, not only the first files.
      const total = totals.get(action.skill)!;
      return total <= perSkill || Math.floor(count*perSkill/total) !== Math.floor((count-1)*perSkill/total);
    });
}

export function assessMove(game: Chess, played: Choice): Assessment {
  const color = game.turn();
  const variant = game instanceof AbilityGame;
  const legal = variant ? game.actions() : game.moves({verbose:true});
  const alternatives = legal.filter(a=>!sameMove(a,played));
  const roots = candidates(game,alternatives,24);
  let limited = roots.length !== alternatives.length;
  const maxPly = variant ? 5 : 8;

  // One full reply, then extend captures, promotions and compulsory evasions.
  // Search from the original mover's perspective even on bonus turns.
  function search(ply: number, alpha: number, beta: number): Line {
    const leaf = (value:number) => ({value,moves:[]});
    const maximize = game.turn()===color;
    const winner = variant && game.winner();
    if (winner) return leaf((winner===color?1:-1)*(MATE-ply));
    const checked = !(variant && game.state.duel) && game.isCheck();
    const compulsory = checked || (variant && !!game.state.extraAction);
    if (!variant && (game.isInsufficientMaterial() || game.isThreefoldRepetition() || game.isDrawByFiftyMoves()) && !checked)
      return leaf(0);
    const quiet = ply>1 && !compulsory;
    const standing = quiet && variant ? positionScore(game,color) : undefined;
    if (standing !== undefined && (ply>=maxPly || (maximize ? standing>=beta : standing<=alpha)))
      return leaf(standing);
    const actions = variant ? game.actions(quiet) : game.moves();
    if (standing !== undefined && !actions.length) return leaf(standing);
    if (!actions.length) return leaf(checked ? (maximize?-1:1)*(MATE-ply) : 0);
    if (!variant && checked && (game.isThreefoldRepetition() || game.isDrawByFiftyMoves())) return leaf(0);
    if (ply>=maxPly) return leaf(positionScore(game,color));
    let best: Line = leaf(maximize ? -Infinity : Infinity);
    if (quiet) {
      best = leaf(standing ?? positionScore(game,color));
      if (maximize) alpha = Math.max(alpha,best.value);
      else beta = Math.min(beta,best.value);
      if (alpha>=beta) return best;
    }
    const choices = candidates(game,actions,compulsory ? Infinity : 24);
    if (!quiet && choices.length<actions.length) limited = true;
    for (const {action,rank} of choices) {
      if (quiet && rank===0) break;
      // Do not chase an unbounded sequence of non-capturing checks.
      if (quiet && typeof action==='string' && rank===350 && ply>2) continue;
      const line = explore(game,action,move=>{
        const next = search(ply+1,alpha,beta);
        return {value:next.value,moves:[move.san,...next.moves]};
      }, quiet);
      if (maximize ? line.value>best.value : line.value<best.value) best = line;
      if (maximize) alpha = Math.max(alpha,best.value);
      else beta = Math.min(beta,best.value);
      if (alpha>=beta) break;
    }
    return best;
  }

  function inspect(action: Option, floor:number) {
    return explore(game,action,move=>{
      const opponent = game.turn()!==color;
      const line = search(1,floor,Infinity);
      return {san:move.san,action,opponent,...line};
    });
  }
  const actual = inspect(played,-Infinity);
  let best = actual;
  let second = -Infinity;
  for (const {action} of roots) {
    // Preserve exact first and second scores for the exceptional-move threshold.
    const next = inspect(action,second);
    if (next.value>best.value) { second=best.value; best=next; }
    else second=Math.max(second,next.value);
  }
  const loss = Math.round(best.value-actual.value);
  const gap = Number.isFinite(second) ? Math.round(best.value-second) : 0;
  // A routine equal trade or a free capture is not exceptional just because
  // the other moves hang material. Require a forced win or real material risk.
  const offered = game.get(played.from)?.type;
  const taken = game.get(played.to)?.type;
  const risk = (!('kind' in played) || played.kind==='move') && offered && material[offered] - (taken ? material[taken] : 0) >= 150
    && actual.opponent && !!actual.moves[0]?.replace('×','x').includes('x'+played.to);
  const exceptional = best.value>=90000 || (risk && best.value>=-50);
  const grade = gradeMove(loss,!limited && exceptional ? gap : 0,legal.length);
  return {grade,best:best.san,white:color==='w'?actual.value:-actual.value,
    candidate:typeof best.action==='string' ? best.action : 'kind' in best.action ? best.action : best.action.san,
    reply:actual.opponent ? actual.moves[0] : undefined, continuation:actual.moves,
    mate:Math.abs(actual.value)===MATE-1,loss,gap,limited};
}
