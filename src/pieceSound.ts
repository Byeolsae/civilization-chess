import { HADES_CLOSE_MS, POSEIDON_RISE_MS, BALLISTA_HIT_MS, MARS_HIT_MS, MINOTAUR_HIT_MS, ZEUS_HIT_MS, chargeTiming } from './skillTiming';
import type { AbilityAction } from './AbilityGame';
import type { Color, Move } from 'chess.js';
import { audioContext } from './musicOutput';

const names = ['game-start','game-end','move-self','move-opponent','capture','castle',
  'move-check','promote','notify','illegal','tenseconds'] as const;
type Sound = typeof names[number];

export type MatchAudioState = {
  round: object;
  fresh: boolean;
  ply: number;
  move?: Pick<Move, 'color' | 'flags' | 'promotion' | 'captured'>;
  player?: Color;
  skillAction?: AbilityAction;
  check: boolean;
  over: boolean;
  mate: boolean;
  reviewing: boolean;
  illegal: number;
  request: boolean;
  clocks?: Partial<Record<Color, number>> | null;
};

export function matchSounds(previous: MatchAudioState | undefined, state: MatchAudioState): Sound[] {
  const {move, player, ply, over} = state;
  if (state.reviewing) return [];
  if (!previous || previous.round !== state.round) {
    return state.fresh && !ply && !over ? ['game-start'] : [];
  }
  if (state.request && !previous.request) return ['notify'];
  if (over) {
    if (previous.over) return [];
    const checkAlreadyPlayed = previous.ply===ply && previous.check;
    return state.mate && !checkAlreadyPlayed ? ['move-check','game-end'] : ['game-end'];
  }
  if (state.illegal !== previous.illegal) return ['illegal'];
  if (ply === previous.ply + 1) {
    const tap = player && move && move.color !== player ? 'move-opponent' : 'move-self';
    if (state.skillAction) return [tap];
    if (state.check) return ['move-check'];
    if (move?.promotion) return ['promote'];
    if (move && /[kq]/.test(move.flags)) return ['castle'];
    if (move && (move.captured || /[ce]/.test(move.flags))) return ['capture'];
    if (move) return [tap];
  }
  for (const color of ['w','b'] as const) {
    if (player && color !== player) continue;
    const time = state.clocks?.[color];
    if (time && time <= 10000 && (previous.clocks?.[color] ?? 0) > 10000) return ['tenseconds'];
  }
  return [];
}

const buffers = new Map<Sound, Promise<AudioBuffer>>();
function load(name: Sound) {
  let buffer = buffers.get(name);
  if (!buffer) {
    buffer = fetch('/media/match-sounds/' + name + '.mp3')
      .then(response => response.arrayBuffer())
      .then(data => audioContext().decodeAudioData(data))
      .catch(error => { buffers.delete(name); throw error; });
    buffers.set(name, buffer);
  }
  return buffer;
}

export function preloadSounds() {
  void Promise.allSettled(names.map(load));
}

export async function playSounds(names: Sound[]) {
  if (!names.length) return;
  try {
    const ctx = audioContext();
    if (ctx.state === 'suspended') await ctx.resume();
    const clips = await Promise.all(names.map(load));
    if (ctx.state !== 'running') return;
    let start = ctx.currentTime;
    for (const buffer of clips) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => source.disconnect();
      source.start(start);
      start += buffer.duration;
    }
  } catch { /* Missing audio must not interrupt a match. */ }
}

// Reuse the preloaded match samples. Scheduling against the audio clock keeps
// paving in sync even if a frame is late.
export function scheduleMoveTaps(sound: 'move-self'|'move-opponent', offsets: number[]) {
  let cancelled=false;
  const sources: AudioBufferSourceNode[]=[];
  try {
    const ctx=audioContext();
    if(ctx.state==='suspended') void ctx.resume().catch(()=>{});
    const start=ctx.currentTime;
    void load(sound).then(buffer=>{
      if(cancelled || ctx.state!=='running')return;
      const base=Math.max(start,ctx.currentTime-offsets[0]/1000);
      for(const ms of offsets){
        const source=ctx.createBufferSource();
        source.buffer=buffer;
        source.connect(ctx.destination);
        source.onended=()=>source.disconnect();
        source.start(base+ms/1000);
        sources.push(source);
      }
    }).catch(()=>{});
  } catch { /* Missing audio must not interrupt a match. */ }
  return ()=>{
    cancelled=true;
    sources.forEach(source=>source.stop());
  };
}

export function skillTapOffset(action:AbilityAction) {
  switch(action.skill){
    case 'hades': return HADES_CLOSE_MS;
    case 'poseidon': return POSEIDON_RISE_MS;
    case 'zeus': return ZEUS_HIT_MS;
    case 'minotaur': return MINOTAUR_HIT_MS;
    case 'pilum': return MARS_HIT_MS;
    case 'ballista': return BALLISTA_HIT_MS;
    case 'geobukseon': {
      const dx=action.to.charCodeAt(0)-action.from.charCodeAt(0);
      const dy=Number(action.to[1])-Number(action.from[1]);
      return chargeTiming(Math.hypot(dx,dy)*100).impact;
    }
    default: return 0;
  }
}
