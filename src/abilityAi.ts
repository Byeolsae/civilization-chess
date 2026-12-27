import { AbilityGame, type AbilityAction } from "./AbilityGame";
import { strategicScore, tacticalPriority } from "./strategicScore";
import { profiles, pickCandidate, expertLevel } from "./aiProfiles";
import type { Difficulty } from "./matchSettings";
import type { Color } from "chess.js";
const value = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 2000 };
export function score(game: AbilityGame, color: Color) {
  const winner = game.winner();
  if (winner) return winner === color ? 100000 : -100000;
  if (game.isCheckmate()) return game.turn() === color ? -100000 : 100000;
  let total = 0;
  const units = game.units();
  const cargo = new Set(units.flatMap(unit => unit.cargo));
  for (const p of units)
    if (p.square || cargo.has(p.id) || game.state.duel?.attacker===p.id || game.state.duel?.defender===p.id) {
      const sign = p.owner === color ? 1 : -1;
      const center = p.square
        ? 7 -
          Math.abs(p.square.charCodeAt(0) - 97 - 3.5) -
          Math.abs(Number(p.square[1]) - 1 - 3.5)
        : 0;
      total +=
        sign *
        (value[p.type] +
          (p.lives - 1) * 70 +
          p.glory * 35 -
          (p.judgment && !p.judgment.executedAt ? value[p.type] * (.12 + p.judgment.kills * .22) : 0) -
          Object.keys(p.effects).length * 25 +
          center * (p.type === "n" ? 10 : 3));
    }
  if (game.checked(color)) total -= 130;
  if (game.checked(color === "w" ? "b" : "w")) total += 130;
  return total;
}
export function chooseAbilityAction(
  game: AbilityGame,
  difficulty: Difficulty,
): AbilityAction | null {
  const actions = game.actions();
  if (!actions.length) return null;
  const c = game.turn();
  const level = profiles[difficulty];
  const expert = expertLevel(difficulty);
  const remaining = game.state.clocks?.[c];
  const budget = remaining == null ? level.maxTimeMs : Math.max(100, Math.min(level.maxTimeMs,remaining/14));
  const deadline = performance.now() + budget;
  // Prioritize captures and tactical abilities before considering large area-target sets.
  function order(moves: AbilityAction[]) {
    return moves.map(action=>({action, rank:priority(action)}))
      .sort((a,b)=>b.rank-a.rank).map(item=>item.action);
  }
  function priority(a: AbilityAction) {
    const duel=game.state.duel;
    if(duel && a.kind==='duel'){
      const enemy=[duel.attacker,duel.defender].find(id=>game.state.pieces[id].owner!==game.turn())!;
      const edge=['a','h'].includes(a.to[0])||['1','8'].includes(a.to[1]);
      return (duel.positions[enemy]===a.to ? 10000 : 0) + (edge ? -200 : 20);
    }
    if (expert || a.skill === "geobukseon") return tacticalPriority(game,a);
    const p = game.unit(a.to);
    return (
      (p && p.owner !== game.turn() ? value[p.type] : 0) +
      (a.kind === "move" ? 10 : 0) +
      (a.skill === "ballista" ? 200 : 0) +
      (a.skill === "osiris" ? 500 : 0) +
      (a.skill === "anubis" ? (a.id?.split(",").reduce((sum, id) => sum + value[game.state.pieces[id].type] * .25, 0) ?? 0) : 0)
    );
  }
  if (actions.length===1) return actions[0];
  const timeout = Symbol("ability timeout");
  // Move order only: positions with different skill timers must never share scores.
  const preferred = new Map<string,string>();
  const signature = (a:AbilityAction)=>[a.from,a.to,a.skill,a.id,a.direction,a.promotion].join(':');
  let iteration = 0;
  const quiescence = difficulty==='deity' ? 4 : difficulty==='immortal' ? 3 : 2;
  const checkTime = () => { if (performance.now() >= deadline) throw timeout; };

  function search(depth: number, alpha: number, beta: number, ply:number): number {
    checkTime();
    const winner = game.winner();
    if (winner) return (winner===c ? 1 : -1)*(100000-ply);
    if (!expert && depth<=0) return score(game,c);
    const maximize = game.turn()===c;
    const checked = expert && !game.state.duel && game.isCheck();
    const compulsory = checked || (!!game.state.extraAction || !!game.state.vestaBonus || !!game.flameChoices.length);
    const tactical = depth<=0 && !compulsory;
    let best = maximize ? -Infinity : Infinity;
    if (tactical) {
      best = strategicScore(game,c);
      if (depth<=-quiescence) return best;
      if (maximize) alpha = Math.max(alpha,best);
      else beta = Math.min(beta,best);
      if (alpha>=beta) return best;
    }
    const replies = game.actions(tactical);
    if (!replies.length) {
      if (tactical) return best;
      return game.isCheckmate() ? (maximize ? -1 : 1)*(100000-ply) : 0;
    }
    if (depth<=-quiescence) return strategicScore(game,c);
    // Always consider every check evasion. At the first reply cover quiet threats
    // as well as captures; only cap large sets of interchangeable skill targets.
    const broad = ply===1 && iteration<=2;
    const width = !expert ? level.replies : compulsory ? Infinity :
      tactical ? 6 : broad ? Math.max(48,level.replies*2) : Math.ceil(level.replies/2);
    const ordered = order(replies);
    const key = expert && depth>0 ? game.hash() : '';
    const hint = preferred.get(key);
    if (hint) {
      const index = ordered.findIndex(a=>signature(a)===hint);
      if (index>0) ordered.unshift(...ordered.splice(index,1));
    }
    const candidates = expert && broad && !compulsory
      ? ordered.filter((a,i)=>i<width || a.kind==='move')
      : ordered.slice(0,width);
    for (const reply of candidates) {
      checkTime();
      const value = game.explore(reply,()=>search(depth-1,alpha,beta,ply+1),tactical);
      if (maximize ? value>best : value<best) {
        best = value;
        if (key) preferred.set(key,signature(reply));
      }
      if (maximize) alpha = Math.max(alpha,best);
      else beta = Math.min(beta,best);
      if (alpha>=beta) break;
    }
    return best;
  }

  let ranked: { action: AbilityAction; score: number }[] = [];
  const roots = order(actions);
  for (let depth = 1; depth <= level.abilityDepth; depth++) {
    iteration = depth;
    // At depth two retain quiet escapes even when the static evaluation is low.
    const candidates = depth===1 ? roots : expert && depth===2
      ? ranked.filter(({action},i)=>i<32 || action.kind==='move').map(item=>item.action)
      : ranked.slice(0, expert ? Math.ceil(level.replies/2) : 16).map(item=>item.action);
    const pass: typeof ranked = [];
    let alpha = -Infinity;
    try {
      for (const action of candidates) {
        checkTime();
        const result = game.explore(action,()=>search(depth-1,alpha-level.margin-1,Infinity,1));
        pass.push({action,score:result});
        if (result===99999) return action;
        alpha = Math.max(alpha,result);
      }
    } catch (error) {
      if (error!==timeout) throw error;
      if (!ranked.length) ranked = pass.sort((a,b)=>b.score-a.score);
      break;
    }
    ranked = pass.sort((a,b)=>b.score-a.score);
    if (alpha>=90000) break;
  }
  return ranked.length ? pickCandidate(ranked,difficulty,Math.random).action : roots[0];
}
