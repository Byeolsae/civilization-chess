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
    return state.mate ? ['move-check','game-end'] : ['game-end'];
  }
  if (state.illegal !== previous.illegal) return ['illegal'];
  if (ply === previous.ply + 1) {
    if (state.check) return ['move-check'];
    if (move?.promotion) return ['promote'];
    if (move && /[kq]/.test(move.flags)) return ['castle'];
    if (move && (move.captured || /[ce]/.test(move.flags))) return ['capture'];
    if (move) return [player && move.color !== player ? 'move-opponent' : 'move-self'];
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
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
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
