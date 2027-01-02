import type { Color } from 'chess.js';
import { rankPoints, type Rating, type Ladder, type Standing } from '../src/ladder.js';
import type { Room, RoomStore } from './rooms.js';

export type Update = { id:string; previous:Rating|null; next:Rating };
export type Snapshot = { photos?:Map<string,string>; names?:Map<string,string>; total:number; position:number|null; self:Rating|null; rows:[string,Rating][] };
export const limit = 100;
const empty = {points:0,win:0,draw:0,loss:0};

export function publicLadder(id:string, snapshot:Snapshot):Ladder {
  const standing = (key:string, stats:Rating, position:number|null):Standing => ({
    ...(snapshot.photos?.has(key)?{photo:snapshot.photos.get(key)}:{}),
    ...stats, ...(snapshot.names?.has(key)?{name:snapshot.names.get(key)}:{}), position, tag:key.slice(0,10).toUpperCase(),
  });
  return {
    me:standing(id,snapshot.self??empty,snapshot.position),
    total:snapshot.total,
    top:snapshot.rows.map(([key,stats],i)=>standing(key,stats,i+1)),
  };
}

// Read both ratings at settlement, then compare them AND the room revision
// in the same store operation. Concurrent games cannot overwrite each other.
export async function finishRound(store:RoomStore, room:Room, expected:number, winner:Color|null) {
  const w = room.identities?.[room.seats.w!], b = room.identities?.[room.seats.b!];
  if (!w || !b || w===b || room.rankChanges) return store.swap(room,expected);
  const ratings = await store.ratings(w,b);
  const updates = [w,b].map((id,i)=>{
    const previous = ratings[i];
    const current = previous??empty;
    const outcome = winner===null?'draw':winner===(i===0?'w':'b')?'win':'loss';
    const next = {...current, points:Math.max(0,current.points+rankPoints[outcome])};
    next[outcome]++;
    return {id,previous,next};
  });
  const delta = (u:Update)=>u.next.points-(u.previous?.points??0);
  for(const [index,color] of (['w','b'] as const).entries()){
    const profile=room.profiles?.[room.seats[color]!];
    if(profile)profile.points=updates[index].next.points;
  }
  room.rankChanges = {w:delta(updates[0]),b:delta(updates[1])};
  return store.swap(room,expected,updates);
}
