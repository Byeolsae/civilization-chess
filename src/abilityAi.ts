import { AbilityGame, type AbilityAction } from "./AbilityGame";
import { profiles, pickCandidate } from "./aiProfiles";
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
  const deadline = performance.now() + level.maxTimeMs;
  // Prioritize captures and tactical abilities before considering large area-target sets.
  actions.sort((a, b) => priority(b) - priority(a));
  function priority(a: AbilityAction) {
    const duel=game.state.duel;
    if(duel && a.kind==='duel'){
      const enemy=[duel.attacker,duel.defender].find(id=>game.state.pieces[id].owner!==game.turn())!;
      const edge=['a','h'].includes(a.to[0])||['1','8'].includes(a.to[1]);
      return (duel.positions[enemy]===a.to ? 10000 : 0) + (edge ? -200 : 20);
    }
    const p = game.unit(a.to);
    return (
      (p && p.owner !== game.turn() ? value[p.type] : 0) +
      (a.kind === "move" ? 10 : 0) +
      (a.skill === "ballista" ? 200 : 0) +
      (a.skill === "osiris" ? 500 : 0) +
      (a.skill === "anubis" ? (a.id?.split(",").reduce((sum, id) => sum + value[game.state.pieces[id].type] * .25, 0) ?? 0) : 0)
    );
  }
  const timeout = Symbol("ability timeout");
  function search(depth: number, alpha: number, beta: number): number {
    if (performance.now() >= deadline) throw timeout;
    if (!depth || game.winner()) return score(game, c);
    const replies = game.actions();
    if (!replies.length) return game.isCheckmate() ? score(game, c) : 0;
    // Extra actions and duels can give the same side another turn.
    const maximize = game.turn() === c;
    let best = maximize ? -Infinity : Infinity;
    const width = depth === 1 ? level.replies : Math.min(level.replies, 6);
    replies.sort((a,b) => priority(b) - priority(a));
    for (const reply of replies.slice(0,width)) {
      if (performance.now() >= deadline) throw timeout;
      game.perform(reply);
      try {
        const value = search(depth - 1, alpha, beta);
        best = maximize ? Math.max(best, value) : Math.min(best, value);
        if (maximize) alpha = Math.max(alpha, best);
        else beta = Math.min(beta, best);
      } finally {
        game.undo();
      }
      if (alpha >= beta) break;
    }
    return best;
  }

  let ranked: { action: AbilityAction; score: number }[] = [];
  for (let depth = 1; depth <= level.abilityDepth; depth++) {
    // Deeper passes concentrate on the strongest moves of the last complete pass.
    const candidates = depth === 1 ? actions : ranked.slice(0, depth === 2 ? 16 : 6).map(item => item.action);
    const pass: typeof ranked = [];
    let alpha = -Infinity;
    try {
      for (const action of candidates) {
        if (performance.now() >= deadline) throw timeout;
        game.perform(action);
        try {
          const result = search(depth - 1, alpha - level.margin - 1, Infinity);
          pass.push({ action, score: result });
          alpha = Math.max(alpha, result);
        } finally {
          game.undo();
        }
      }
    } catch (error) {
      if (error !== timeout) throw error;
      if (!ranked.length) ranked = pass.sort((a,b) => b.score - a.score);
      break;
    }
    ranked = pass.sort((a,b) => b.score - a.score);
    if (alpha >= 90000) break;
  }
  return ranked.length ? pickCandidate(ranked, difficulty, Math.random).action : actions[0];
}
