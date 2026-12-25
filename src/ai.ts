import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { profiles, pickCandidate, expertLevel } from './aiProfiles';
import type { Difficulty } from './matchSettings';

export type AiMove = Pick<Move, 'from' | 'to' | 'promotion'>;
export type SearchResult = { move: AiMove | null; depth: number; nodes: number };
const values: Record<PieceSymbol, number> = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };
const MATE = 100000;

export function evaluate(game: Chess) {
  const board = game.board();
  let material = 0;
  for (const row of board) for (const p of row) if (p && p.type !== 'p') material += values[p.type];
  let score = 0;
  for (let rank = 0; rank < 8; rank++) for (let file = 0; file < 8; file++) {
    const piece = board[rank][file];
    if (!piece) continue;
    const advance = piece.color === 'w' ? 6 - rank : rank - 1;
    const center = 7 - Math.abs(3.5 - file) - Math.abs(3.5 - rank);
    let position = 0;
    if (piece.type === 'p') position = advance * (material < 1800 ? 20 : 9) + center * 3;
    if (piece.type === 'n') position = center * 12;
    if (piece.type === 'b') position = center * 7;
    if (piece.type === 'r') position = advance * 3;
    if (piece.type === 'q') position = center * 3;
    if (piece.type === 'k') position = material < 1800 ? center * 12 : -center * 8 + (file === 2 || file === 6 ? 25 : 0);
    score += (piece.color === 'w' ? 1 : -1) * (values[piece.type] + position);
  }
  return score * (game.turn() === 'w' ? 1 : -1);
}

function movePriority(move: Move) {
  return (move.captured ? 10 * values[move.captured] - values[move.piece] : 0)
    + (move.promotion ? values[move.promotion] : 0) + (move.san.includes('+') ? 40 : 0)
    + (move.san.includes('#') ? MATE : 0) + (move.san.startsWith('O-O') ? 30 : 0);
}

// Searches a disposable board in a Web Worker. Every branch unwinds even on timeout.
export function chooseAiMove(game: Chess, difficulty: Difficulty, overrides: Partial<Pick<typeof profiles.hard, 'maxDepth' | 'maxNodes' | 'maxTimeMs'>> & { random?: () => number } = {}): SearchResult {
  const limits = { ...profiles[difficulty], ...overrides };
  const deadline = performance.now() + limits.maxTimeMs;
  const random = overrides.random ?? Math.random;
  const timeout = Symbol('search timeout');
  let nodes = 0;
  const drawn = () => game.isInsufficientMaterial() || game.isThreefoldRepetition() || game.isDrawByFiftyMoves();
  const rootMoves = game.moves({ verbose: true }).sort((a, b) => movePriority(b) - movePriority(a));
  if (!rootMoves.length || drawn()) return { move: null, depth: 0, nodes };
  let best = rootMoves[0];
  let completedDepth = 0;
  const preferred = new Map<string,string>();
  const killers = new Map<number,string>();
  const expert = expertLevel(difficulty);
  function order(san:string, hint:string | undefined, ply:number) {
    if (san===hint) return 30000;
    if (san.endsWith('#')) return 20000;
    if (san.includes('=')) return 12000;
    if (san.includes('x')) {
      const square = san.split('x')[1].slice(0,2) as Square;
      const victim = game.get(square);
      return 1000 + (victim ? 10*values[victim.type] : 1000) - (/^[KQRBN]/.test(san) ? values[san[0].toLowerCase() as PieceSymbol] : values.p);
    }
    if (san===killers.get(ply)) return 800;
    if (san.endsWith('+')) return 500;
    if (san.startsWith('O-O')) return 300;
    return /[de][45]/.test(san) ? 80 : /^[NB]/.test(san) ? 40 : 0;
  }

  function search(depth: number, alpha: number, beta: number, ply: number, quietLeft: number): number {
    if (++nodes > limits.maxNodes || performance.now() >= deadline) throw timeout;
    const moves = game.moves();
    if (!moves.length) return game.isCheck() ? -MATE + ply : 0;
    if (drawn()) return 0;
    const checked = game.isCheck();
    if (depth <= 0) {
      const standing = evaluate(game);
      if (quietLeft <= 0) return standing;
      if (!checked) {
        if (standing >= beta) return standing;
        alpha = Math.max(alpha, standing);
      }
    }
    const key = expert && depth>0 ? game.hash() : '';
    const hint = preferred.get(key);
    const candidates = (depth > 0 || checked ? moves : moves.filter(san => san.includes('x') || san.includes('=')))
      .map(move=>({move,priority:order(move,hint,ply)})).sort((a,b)=>b.priority-a.priority);
    for (const {move} of candidates) {
      game.move(move);
      let value: number;
      try { value = -search(depth - 1, -beta, -alpha, ply + 1, depth <= 0 ? quietLeft - 1 : quietLeft); }
      finally { game.undo(); }
      if (key && value>alpha) preferred.set(key,move);
      if (value >= beta) {
        if (key && !move.includes('x')) killers.set(ply,move);
        return value;
      }
      alpha = Math.max(alpha, value);
    }
    return alpha;
  }

  for (let depth = 1; depth <= limits.maxDepth; depth++) {
    const scored: { move: Move; score: number }[] = [];
    rootMoves.sort((a, b) => (b === best ? MATE * 2 : movePriority(b)) - (a === best ? MATE * 2 : movePriority(a)));
    let alpha = -Infinity;
    try {
      for (const move of rootMoves) {
        game.move(move);
        let score: number;
        try { score = -search(depth - 1, -Infinity, -alpha + limits.margin + 1, 1, limits.quiet); }
        finally { game.undo(); }
        scored.push({ move, score });
        alpha = Math.max(alpha, score);
      }
    } catch (error) {
      if (error !== timeout) throw error;
      break; // Use only a fully evaluated iteration; keep a legal fallback at depth zero.
    }
    scored.sort((a, b) => b.score - a.score);
    best = pickCandidate(scored, difficulty, random).move;
    completedDepth = depth;
    if (scored[0].score >= MATE / 2) break;
  }
  return { move: { from: best.from, to: best.to, ...(best.promotion ? { promotion: best.promotion } : {}) }, depth: completedDepth, nodes };
}
