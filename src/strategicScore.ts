import { previewActives } from './draft';
import type { Color } from 'chess.js';
import type { AbilityGame, AbilityAction } from './AbilityGame';
import { effectActive } from './abilityState';

const worth = {p:100,n:325,b:340,r:515,q:960,k:300};

// Static evaluation for the upper tiers. All terms are measured in centipawns.
export function strategicScore(game: AbilityGame, perspective: Color) {
  const winner = game.winner();
  if (winner) return winner===perspective ? 100000 : -100000;
  const units = game.units();
  const carried = new Set(units.flatMap(p=>p.cargo));
  const duel = game.state.duel;
  const alive = units.filter(p=>p.square || carried.has(p.id) || duel?.attacker===p.id || duel?.defender===p.id);
  const endgame = alive.filter(p=>p.type!=='p' && p.type!=='k').length<=4;
  let total = 0;
  for (const side of ['w','b'] as const) {
    const army = alive.filter(p=>p.owner===side);
    const pawns = army.filter(p=>p.type==='p');
    const democracy = game.has(side,'democracy');
    const turn = game.state.turns[side];
    let points = 0;
    if (!game.state.activeUsed[side] && game.loadouts[side].active!=='pending' && !previewActives.has(game.loadouts[side].active))
      points += game.state.ply<8 ? 115 : 70;
    if (army.filter(p=>p.type==='b').length>=2) points+=30;
    for (const p of army) {
      const base = worth[p.type];
      points += base + (p.lives-1)*78 + p.glory*35;
      if (p.judgment && !p.judgment.executedAt) points -= base*(.09+.24*p.judgment.kills);
      if (p.charmed) points -= base*1.5;
      if (p.type==='p' && democracy) points += 30+Math.round(230/pawns.length**2);
      if (!p.square) continue;
      const file = p.square.charCodeAt(0)-97;
      const rank = side==='w' ? Number(p.square[1])-1 : 8-Number(p.square[1]);
      const center = 7-Math.abs(file-3.5)-Math.abs(rank-3.5);
      if (p.type==='p') {
        points += [0,0,5,14,25,48,105,0][rank] + center*3;
        if ((file===3 || file===4) && rank>=3) points+=18;
        if (pawns.some(other=>other!==p && other.square?.[0]===p.square![0])) points-=9;
      }
      if (p.type==='n' || p.type==='b') points+=center*(p.type==='n'?9:5) - (rank===0?18:0);
      if (p.type==='r') points+=rank===6 ? 26 : 0;
      if (p.type==='q' && rank>1 && turn<6) points-=24;
      if (p.type==='k') {
        if (democracy || endgame) points+=center*9;
        else {
          points -= rank*28;
          if (rank===0 && (file===6 || file===2)) points+=55;
          points += pawns.filter(q=>q.square && Math.abs(q.square.charCodeAt(0)-97-file)<=1 &&
            Number(q.square[1])===(side==='w'?2:7)).length*9;
        }
      }
      if (effectActive(game.state,p,'shock') || effectActive(game.state,p,'stun')) {
        const turns = Math.max(p.effects.shock??0,p.effects.stun??0)-turn+1;
        points -= Math.min(115,base*.09)*Math.min(turns,3);
      } else if (effectActive(game.state,p,'disarm')) points -= base*.045;
      if (p.cooldownUntil>turn) points-=Math.min(30,(p.cooldownUntil-turn)*7);
    }
    total += side===perspective ? points : -points;
  }
  return total;
}

export function tacticalPriority(game: AbilityGame, action: AbilityAction) {
  const {from,to,skill} = action;
  const p = game.unit(from), target = game.unit(to);
  if (action.kind==='move') {
    const capture = target ? 2000+worth[target.type]*10-(p?worth[p.type]:0) : 0;
    const center = 7-Math.abs(to.charCodeAt(0)-100.5)-Math.abs(Number(to[1])-4.5);
    const develop = p && (p.type==='n'||p.type==='b') && /[18]/.test(from) ? 28 : 0;
    const castle = p?.type==='k' && Math.abs(from.charCodeAt(0)-to.charCodeAt(0))===2;
    return capture + (action.promotion==='q'?12000:0) + (castle?85:0) + center*9 + develop;
  }
  if (skill==='geobukseon') {
    const {victim} = game.chargeFor(action);
    return !victim ? 0 : victim.owner === game.turn() ? -worth[victim.type]*10 : 2000+worth[victim.type]*10;
  }
  if (skill==='ballista' && target) return 3000+worth[target.type]*10;
  if (skill==='osiris' && action.id) return 800+worth[game.state.pieces[action.id].type];
  if (skill==='anubis') return action.id!.split(',').reduce((n,id)=>n+worth[game.state.pieces[id].type]/30,0);
  if (skill==='minotaur') return 42;
  if (target && target.owner!==game.turn()) return worth[target.type]/16;
  return 12;
}
