export const POSEIDON_WAVE_MS = 900;
export const BALLISTA_LAUNCH_MS = 800;
export const BALLISTA_HIT_MS = BALLISTA_LAUNCH_MS + 260;
export const BALLISTA_DESTRUCTION_MS = 700;
export const BALLISTA_COOLDOWN_FADE_MS = 420;
export const BALLISTA_EFFECT_MS = BALLISTA_HIT_MS + BALLISTA_DESTRUCTION_MS + BALLISTA_COOLDOWN_FADE_MS + 40;
export const POSEIDON_RETURN_MS = 380;
export const POSEIDON_EFFECT_MS = POSEIDON_WAVE_MS + POSEIDON_RETURN_MS + 100;

export const MARS_HIT_MS = 480;
export const MARS_RESTORE_MS = 800;

// Start the push when the wave reaches the near edge of the piece.
export function wavePushDelay(from:string,to:string){
  const horizontal = from[1]===to[1];
  const index = horizontal ? from.charCodeAt(0)-97 : Number(from[1])-1;
  const increasing = horizontal ? from[0]<to[0] : from[1]<to[1];
  return (increasing ? index : 7-index)*POSEIDON_WAVE_MS/8;
}
