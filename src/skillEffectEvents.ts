import type { RomanLaw } from './romanLaws';
import type { Color, PieceSymbol, Square } from 'chess.js';
import type { AbilityAction } from './AbilityGame';
import type { AbilityState } from './abilityState';
import { activeArea } from './activeTargeting';
import { adjacentSquares } from './abilityState';

export type SkillEffect = { cooldownReduced?: boolean; waveHits?: Square[]; law?: RomanLaw; ranged?: boolean; minotaurOwner?: Color; blocked?: boolean; legionBlock?:Square; legionHitMs?:number; siegeId?: string; chargeVictim?: Square; displacements?: {from:Square;to:Square|null}[]; skill: string; from: Square; to: Square; squares: Square[]; direction?: number; shieldOwner?: Color; shieldStyle?: string; stunned?: Square[]; souls?: { type: PieceSymbol; owner: Color; lives: number; revived: boolean }[]; victim?: { type: PieceSymbol; owner: Color; lives: number; revived: boolean } };
export function boardPoint(square: Square, flipped: boolean) {
  const x = square.charCodeAt(0) - 97, y = 8 - Number(square[1]);
  return { x: ((flipped ? 7 - x : x) + .5) * 100, y: ((flipped ? 7 - y : y) + .5) * 100 };
}
export function impactPoint(effect:SkillEffect, flipped:boolean) {
  const to = boardPoint(effect.to, flipped);
  if (effect.skill !== 'ballista' || !effect.blocked) return to;
  const from = boardPoint(effect.from, flipped);
  const fraction = 47 / (Math.hypot(from.x-to.x,from.y-to.y) || 1);
  return {x:to.x+(from.x-to.x)*fraction, y:to.y+(from.y-to.y)*fraction};
}
// Visual events are derived only from committed actions, never from previews or AI search.
export function skillEffects(action: AbilityAction, before: AbilityState, after: AbilityState, recordedHits?: Square[]): SkillEffect[] {
  const result: SkillEffect[] = [];
  if (action.kind === 'skill' && action.skill) {
    let squares = activeArea(action.skill, action.to, action.direction);
    if (action.skill === 'anubis' && action.id) squares = action.id.split(',').flatMap(id => after.pieces[id]?.square ? [after.pieces[id].square!] : []);
    const waveHits = action.skill === 'poseidon' ? Object.values(before.pieces).flatMap(p =>
      p.square && after.pieces[p.id]?.square && p.square !== after.pieces[p.id].square ? [p.square] : []
    ) : undefined;
    const minotaurOwner = action.skill === 'minotaur' ? Object.values(before.pieces).find(p=>p.square===action.from)?.owner : undefined;
    if (action.skill === 'minotaur') squares = [action.from, ...adjacentSquares(action.from)];
    if (action.skill === 'zeus') squares = recordedHits ? (recordedHits.length ? recordedHits : [action.to]) : [action.to, ...Object.values(after.pieces).filter(p => p.square && p.effects.shock !== before.pieces[p.id]?.effects.shock).map(p => p.square!)];
    const target = Object.values(before.pieces).find(p => p.square === action.to);
    const siegeId = action.skill === 'alesia' ? after.zones.find(z=>z.kind==='siege' && !before.zones.some(old=>old.id===z.id))?.id : undefined;
    const displacements = action.skill === 'geobukseon' ? Object.values(before.pieces).flatMap(p =>
      p.square && p.square !== after.pieces[p.id]?.square ? [{from:p.square, to:after.pieces[p.id].square}] : []
    ) : undefined;
    // A later piece can also die on a trap. Only shatter the first contact.
    const distance = (s:Square) => Math.abs(s.charCodeAt(0)-action.from.charCodeAt(0))+Math.abs(Number(s[1])-Number(action.from[1]));
    const first = displacements?.filter(m => m.from !== action.from).sort((a,b)=>distance(a.from)-distance(b.from))[0];
    const hit = first && !first.to ? first : undefined;
    const guardAbsorbedBolt = action.skill==='ballista' && target?.type==='n' && after.pieces[target.id]?.square && after.pieces[target.id].lives<target.lives;
    const original = action.skill==='trojan' ? target : action.skill==='deploy' && action.id ? before.pieces[action.id] : hit ? Object.values(before.pieces).find(p => p.square === hit.from) : action.skill === 'cleopatra' || (action.skill === 'ballista' && target && !after.pieces[target.id]?.square) ? target : undefined;
    result.push({ ...(waveHits && {waveHits}), ...(minotaurOwner && {minotaurOwner}), ...(((action.skill==="zeus" && recordedHits?.length===0) || (action.skill==="ballista" && action.quiz===false) || guardAbsorbedBolt) && {blocked:true}), ...(siegeId && {siegeId}), ...(displacements && {displacements,chargeVictim:hit?.from}), skill: action.skill, from: action.from, to: action.to, direction: action.direction, squares: [...new Set(squares)], ...(action.skill === 'hades' ? { souls: (action.id ?? '').split(',').flatMap(id => before.pieces[id] ? [{ type: before.pieces[id].type, owner: before.pieces[id].owner, lives: before.pieces[id].lives, revived: before.pieces[id].revived }] : []) } : {}), ...(action.skill === 'minotaur' ? { stunned: Object.values(after.pieces).filter(p => p.square && p.effects.stun !== before.pieces[p.id]?.effects.stun).map(p => p.square!) } : {}), ...(original ? { victim: { type: original.type, owner: original.owner, lives: original.lives, revived: original.revived } } : {}) });
  }
  for (const p of Object.values(after.pieces)) {
    const old = before.pieces[p.id];
    if (!old) continue;
    if (old.effects.disarm !== undefined && p.effects.disarm === undefined && p.square) {
      result.unshift({skill:"pilum-end",from:old.square ?? p.square,to:p.square,squares:[p.square]});
    }
    const sentence = p.judgment?.executedAt;
    if (sentence && sentence !== old.judgment?.executedAt) result.push({ skill: 'judgment', from: sentence, to: sentence, squares: [sentence], victim: { type: p.type, owner: p.owner, lives: p.lives, revived: p.revived } });
    if (old.lives > p.lives && p.square) {
      const king=Object.values(before.pieces).find(q=>q.square===action.to&&q.type==='k'&&q.owner===p.owner);
      const attacker=Object.values(before.pieces).find(q=>q.square===action.from);
      const guarding=p.type==='n'&&king&&attacker&&after.pieces[attacker.id]?.square===action.from;
      const parry = (p.type==='p'||p.type==='n') && action.kind==='move' && attacker && after.pieces[attacker.id]?.square===action.from;
      result.push({skill:guarding?'guard-block':'shield',from:guarding||parry||action.skill==="ballista"?action.from:p.square,to:guarding?action.to:p.square,squares:[p.square],...(action.skill==='ballista' && {ranged:true}),shieldOwner:p.owner,shieldStyle:p.type==='n'?'praetorian':'sparta',...(guarding||parry?{victim:{type:attacker.type,owner:attacker.owner,lives:attacker.lives,revived:attacker.revived}}:{})});
    }
    if (!old.square && p.square && p.revived && !old.revived && action.skill !== 'osiris') result.push({ skill: 'revive', from: p.square, to: p.square, squares: [p.square] });
  }
  if (action.quiz === false) result.push({ skill: 'sphinx', ranged: action.skill === 'ballista', from: action.from, to: action.to, squares: [action.to] });
  for (const owner of ['w','b'] as const) {
    const old = before.vesta?.[owner], fire = after.vesta?.[owner];
    if (!old) continue;
    const from = old.origin ?? (old.carrier && before.pieces[old.carrier]?.square);
    if (!from) continue;
    if (!fire) result.push({skill:'vesta-out',from,to:from,squares:[from]});
    else if (fire.carrier && fire.count>old.count && action.skill!=='vesta-heir') {
      const to = after.pieces[fire.carrier]?.square;
      if (to) result.push({skill:'vesta-heir',from,to,squares:[from,to]});
    }
  }
  for (const zone of before.zones) {
    if (zone.kind==='siege' && !after.zones.some(z=>z.id===zone.id)) {
      result.push({skill:'siege-end',from:zone.center,to:zone.center,squares:zone.squares});
    }
  }
  return result;
}
