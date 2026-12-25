import type { Chess, Color } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import { effectActive } from './abilityState';

const worth = {p:100,n:320,b:330,r:500,q:900,k:300};
type Unit = Pick<VariantUnit,'owner'|'type'|'square'> | VariantUnit;
type VariantUnit = ReturnType<AbilityGame['units']>[number];

// Include passengers and duel participants even though they have no board square.
function army(game: Chess): Unit[] {
  if (!(game instanceof AbilityGame)) {
    return game.board().flatMap(row=>row.flatMap(p=>p ? [{owner:p.color,type:p.type,square:p.square}] : []));
  }
  const pieces = game.units(), duel = game.state.duel;
  const cargo = new Set(pieces.flatMap(p=>p.cargo));
  return pieces.filter(p=>p.square || cargo.has(p.id) || duel?.attacker===p.id || duel?.defender===p.id);
}

function skillValue(game: AbilityGame, p: VariantUnit, base: number) {
  let value = (p.lives-1)*70 + p.glory*35;
  if (p.charmed) value -= base*1.5; // Temporary control, not a permanent capture.
  if (p.judgment && !p.judgment.executedAt) value -= base*(.12 + p.judgment.kills*.22);
  if (!p.square) return value;
  const turn = game.state.turns[p.owner];
  if (p.cooldownUntil>turn) value -= Math.min(30,6*(p.cooldownUntil-turn));
  const disabled = effectActive(game.state,p,'shock') || effectActive(game.state,p,'stun');
  if (disabled || effectActive(game.state,p,'disarm')) {
    const expiry = disabled ? Math.max(p.effects.shock??0,p.effects.stun??0) : p.effects.disarm!;
    // A temporary disable costs activity, not the full material value. A boxed-in
    // queen on the home rank has less to lose than one already in play.
    const home = p.square[1]===(p.owner==='w'?'1':'8') && game.state.ply<12;
    const cost = Math.min(65,base*.09) * (home ? .5 : 1);
    value -= cost * (disabled ? 1 : .45) * (1+.45*Math.min(2,expiry-turn));
  }
  return value;
}

// Shared by the immediate bar and every leaf in the review worker. Keep the
// side-to-move out of the sign: bonus actions need not alternate colors.
export function positionScore(game: Chess, perspective: Color) {
  const variant = game instanceof AbilityGame ? game : null;
  const winner = variant?.winner();
  if (winner) return winner===perspective ? 100000 : -100000;
  const units = army(game);
  const phase = Math.min(1,units.reduce((sum,p)=>sum+(p.type==='q'?4:p.type==='r'?2:p.type==='n'||p.type==='b'?1:0),0)/24);
  let total=0;
  for (const side of ['w','b'] as const) {
    const own = units.filter(p=>p.owner===side);
    const pawns = own.filter(p=>p.type==='p');
    const files = pawns.filter(p=>p.square).map(p=>p.square!.charCodeAt(0));
    const enemy = units.filter(p=>p.owner!==side && p.type==='p' && p.square);
    const democracy = variant?.has(side,'democracy');
    let points = own.filter(p=>p.type==='b').length>=2 ? 30 : 0;
    // Losing the last pawn ends a democracy. Its king is a capturable unit.
    if (democracy) points -= pawns.length===1 ? 180 : pawns.length===2 ? 65 : 0;
    if (variant?.state.activeUsed[side]) points -= 65;
    for (const piece of own) {
      const {square,type} = piece;
      const spentGuard = type==='n' && variant?.has(side,'praetorian') && 'lives' in piece && piece.lives<=1;
      const base = spentGuard ? worth.p : worth[type];
      points += base;
      if (variant && 'lives' in piece) points += skillValue(variant,piece,base);
      if (!square) continue;
      const file = square.charCodeAt(0);
      const rank = side==='w'?Number(square[1])-1:8-Number(square[1]);
      const center = 7-Math.abs(file-100.5)-Math.abs(rank-3.5);
      if (type==='p') {
        const adjacent = files.some(f=>Math.abs(f-file)===1);
        const doubled = files.filter(f=>f===file).length>1;
        const passed = !enemy.some(p=>Math.abs(p.square!.charCodeAt(0)-file)<=1 &&
          (side==='w'?p.square![1]>square[1]:p.square![1]<square[1]));
        points += (rank-1)*9 + center*3 - (adjacent?0:12) - (doubled?10:0);
        if (passed && !doubled) points += [0,4,8,16,30,55,100,0][rank]*(1.5-phase);
      }
      if (type==='n' && !spentGuard) points += center*12;
      if (type==='b') points += center*6;
      if (type==='q') points += center*2;
      if (type==='r') {
        if (!files.includes(file)) points += enemy.some(p=>p.square!.charCodeAt(0)===file)?12:24;
        if (rank===6) points+=22;
      }
      if (type==='k') {
        const shield = pawns.filter(p=>p.square && Math.abs(p.square.charCodeAt(0)-file)<=1 &&
          p.square[1]===(side==='w'?'2':'7')).length;
        const safety = shield*10 - rank*24 - center*5 + (rank===0 && (file===99||file===103)?32:0);
        points += democracy ? center*6 : safety*phase + center*12*(1-phase);
      }
    }
    total += side===perspective ? points : -points;
  }
  return Math.round(total);
}
