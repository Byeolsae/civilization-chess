import { roadHitMs } from './skillTiming';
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

// Short, dry stone contacts. Schedule all eight taps on the audio clock.
export function playRoadPaving() {
  try {
    const ctx=audioContext();
    if(ctx.state!=='running') return;
    const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.095),ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    let low=0;
    for(let i=0;i<samples.length;i++){
      const t=i/ctx.sampleRate;
      const noise=Math.random()*2-1;
      low+=(noise-low)*.34;
      const body=Math.sin(2*Math.PI*318*t)+.55*Math.sin(2*Math.PI*715*t);
      samples[i]=.18*body*Math.exp(-62*t)+(.42*low+.2*noise)*Math.exp(-123*t);
    }
    const start=ctx.currentTime;
    const taps=Array.from({length:8},(_,i)=>{
      const tap=ctx.createBufferSource();
      tap.buffer=buffer;
      tap.playbackRate.value=i===7?.78:i%2?1.12:.96;
      tap.connect(ctx.destination);
      tap.onended=()=>tap.disconnect();
      tap.start(start+roadHitMs(i)/1000);
      return tap;
    });
    return ()=>taps.forEach(tap=>tap.stop());
  } catch { /* Audio availability never affects gameplay. */ }
}

// Short wooden crack over a descending low-frequency impact.
export function playChargeImpact() {
  try {
    const ctx = audioContext();
    if (ctx.state !== 'running') return;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*.42), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let low = 0;
    for (let i=0; i<samples.length; i++) {
      const t = i/ctx.sampleRate;
      const noise = Math.random()*2-1;
      low += (noise-low)*.08;
      const phase = 2*Math.PI*(54*t+3.4*(1-Math.exp(-45*t)));
      samples[i] = .45*Math.sin(phase)*Math.exp(-13*t) + .29*noise*Math.exp(-93*t) + .6*low*Math.exp(-20*t);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => source.disconnect();
    source.start();
  } catch { /* Audio availability never affects gameplay. */ }
}

// Short impact with inharmonic metallic resonances and a sharp transient.
export function playMarsImpact() {
  try {
    const ctx = audioContext();
    if (ctx.state !== 'running') return;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*.55), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++){
      const t=i/ctx.sampleRate, a=t*2*Math.PI;
      samples[i]=.32*(Math.random()*2-1)*Math.exp(-79*t)
        + .25*Math.sin(a*143)*Math.exp(-32*t)
        + .14*Math.sin(a*819)*Math.exp(-10*t)
        + .09*Math.sin(a*1631)*Math.exp(-14*t)
        + .07*Math.sin(a*2676)*Math.exp(-19*t);
    }
    const source=ctx.createBufferSource();
    source.buffer=buffer;
    source.connect(ctx.destination);
    source.onended=()=>source.disconnect();
    source.start();
  } catch { /* Audio availability never affects gameplay. */ }
}

// Fast crack followed by a low, irregular thunder tail.
export function playThunder(){
  try{
    const ctx=audioContext();
    if(ctx.state!=='running')return;
    const clip=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.81),ctx.sampleRate);
    const data=clip.getChannelData(0);
    let bass=0;
    for(let i=0;i<data.length;i++){
      const t=i/ctx.sampleRate,noise=Math.random()*2-1;
      bass+=(noise-bass)*.023;
      data[i]=noise*.35*Math.exp(-52*t)+bass*1.6*Math.exp(-5*t)
        +.32*Math.sin(2*Math.PI*(46*t+2.6*(1-Math.exp(-65*t))))*Math.exp(-12*t);
    }
    const source=ctx.createBufferSource();
    source.buffer=clip;
    source.connect(ctx.destination);
    source.onended=()=>source.disconnect();
    source.start();
  }catch{ /* Sound is optional. */ }
}
