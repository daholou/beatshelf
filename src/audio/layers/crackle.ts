import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';
import { createFlurry, flurryGap } from './flurries.ts';

const REFILL_EVERY_MS = 500;
const SCHEDULE_AHEAD_SEC = 2.5;

export const createCrackle: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx);

  const crackles = new GainNode(ctx, { gain: 0.73 });
  const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4000, Q: -3 });
  soften.connect(crackles).connect(output);

  const noise = sources.doubled(buffers.brown);
  const deepen = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 350, Q: -3 });
  const flicker = new GainNode(ctx, { gain: 0.7 });
  const rumble = new GainNode(ctx, { gain: 0.3 });
  noise.connect(deepen).connect(flicker).connect(rumble).connect(output);
  modulate(ctx, sources.loop(buffers.flicker), 0.3, flicker.gain);

  const pending = new Set<AudioBufferSourceNode>();
  let nextFlurry = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  function scheduleCrackle(when: number, level: number) {
    const buffer = buffers.snaps[Math.floor(random() * buffers.snaps.length)];
    const snap = new AudioBufferSourceNode(ctx, { buffer });
    const gain = new GainNode(ctx, { gain: level });
    snap.connect(gain).connect(soften);
    pending.add(snap);
    snap.onended = () => {
      pending.delete(snap);
      gain.disconnect();
    };
    snap.start(when);
  }

  function fillUntil(end: number) {
    // After a delay, carry on from now instead of replaying what was missed.
    if (nextFlurry < ctx.currentTime) nextFlurry = ctx.currentTime + flurryGap(random);
    while (nextFlurry < end) {
      for (const { offset, level } of createFlurry(random)) scheduleCrackle(nextFlurry + offset, level);
      nextFlurry += flurryGap(random);
    }
  }

  return {
    output,
    stages: { Crackles: crackles, Rumble: rumble },
    start(when) {
      sources.start(when);
      nextFlurry = when + flurryGap(random);
      if (ctx instanceof OfflineAudioContext) {
        fillUntil(ctx.length / ctx.sampleRate);
        return;
      }
      const refill = () => fillUntil(ctx.currentTime + SCHEDULE_AHEAD_SEC);
      refill();
      timer = setInterval(refill, REFILL_EVERY_MS);
    },
    stop(when) {
      clearInterval(timer);
      sources.stop(when);
      for (const snap of pending) snap.stop(when);
    },
    dispose() {
      clearInterval(timer);
      output.disconnect();
    },
  };
};
