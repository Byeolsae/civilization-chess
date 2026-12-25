import type { Chess, Color } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import { positionScore } from './positionScore';
import { gameStatus, opposite } from './game';

export function evaluationShare(cp: number) {
  return 50 + 47 * Math.tanh(cp / 500);
}

export function evaluationLabel(cp: number) {
  if (Math.abs(cp) >= 90000) return cp > 0 ? '+M' : '-M';
  const pawns = Math.round(cp / 10) / 10;
  if (Math.abs(pawns) >= 10) return (pawns > 0 ? '+' : '-') + Math.round(Math.abs(pawns));
  return (pawns > 0 ? '+' : '') + pawns.toFixed(1);
}

// Always white-relative. The bar's share is a visual scale, not a win probability.
export function boardEvaluation(game: Chess, resigned: Color | null = null, viewer: Color = game.turn(), analyzed?: number) {
  const status = gameStatus(game, resigned);
  if (status.over) {
    const winner = status.kind === 'draw' ? null : resigned ? opposite(resigned)
      : game instanceof AbilityGame && game.winner() || opposite(game.turn());
    return { ended: true, cp: null, leader: winner, whiteShare: winner === 'w' ? 100 : winner === 'b' ? 0 : 50, label: winner ? `${winner === 'w' ? '백' : '흑'} 승` : '무승부', description: status.title };
  }
  // Do not expose hidden material during sandstorm or misjudge pieces in the duel arena.
  if (game instanceof AbilityGame && (game.state.duel || game.placementOwner()
    || (game.state.stormUntil[viewer] > 0 && game.state.stormUntil[viewer] >= game.state.turns[viewer]))) return null;
  const cp = analyzed ?? positionScore(game, 'w');
  const label = evaluationLabel(cp);
  const leader: Color | null = label === '0.0' ? null : cp > 0 ? 'w' : 'b';
  return { ended: false, cp, leader, whiteShare: evaluationShare(cp), label,
    description: (leader === 'w' ? '백 우세' : leader === 'b' ? '흑 우세' : '균형') + ' ' + label };
}
