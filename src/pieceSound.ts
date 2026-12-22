import { audioContext } from './musicOutput';

let knock: AudioBuffer | undefined;

// Two brief contacts excite the piece and the lower resonances of the board.
function makeKnock(ctx: AudioContext) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.13), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  const modes = [
    // Hz, decay in seconds, amplitude
    [184, 0.021, 0.18], [318, 0.016, 0.29], [486, 0.012, 0.19],
    [741, 0.008, 0.12], [1127, 0.005, 0.09], [1920, 0.003, 0.055],
  ];
  for (const [delay, strength] of [[0, 1], [0.0065, 0.24]]) {
    const start = Math.round(delay * ctx.sampleRate);
    for (const [hz, decay, gain] of modes) {
      for (let i = start; i < samples.length; i++) {
        const t = (i - start) / ctx.sampleRate;
        samples[i] += strength * gain * Math.exp(-t / decay) * Math.sin(2 * Math.PI * hz * t);
      }
    }
  }
  // Soften the initial tap without losing the attack on small speakers.
  let noise = 0;
  let seed = 42;
  const cutoff = 1 - Math.exp(-2 * Math.PI * 3200 / ctx.sampleRate);
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    seed = (1664525 * seed + 1013904223) >>> 0;
    noise += cutoff * (seed / 2147483648 - 1 - noise);
    samples[i] += 0.25 * noise * Math.exp(-t / 0.0035);
    samples[i] *= Math.min(1, t / 0.00022, (samples.length - i - 1) / 128);
  }
  return buffer;
}
export function playPieceSound() {
  try {
    const ctx = audioContext();
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    const source = ctx.createBufferSource();
    source.buffer = knock ??= makeKnock(ctx);
    source.connect(ctx.destination);
    source.onended = () => source.disconnect();
    source.start();
  } catch { /* Audio may be unavailable. The move is already committed. */ }
}
