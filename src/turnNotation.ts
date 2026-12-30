import type { Color, Move } from 'chess.js';

export function turnLabel(number: number, color: Color) {
  return number + (color === 'w' ? '.' : '...');
}

// Use the position before the action, not the list index. Bonus moves share a turn.
export function moveLabel(move: Pick<Move, 'before' | 'color'>) {
  return turnLabel(Number(move.before.split(' ')[5]), move.color);
}
