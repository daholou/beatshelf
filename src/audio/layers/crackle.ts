import { createSources } from '../sources.ts';
import type { LayerFactory } from '../types.ts';
import { popGap, popLevel } from './pops.ts';

const REFILL_EVERY_MS = 500;
const SCHEDULE_AHEAD_SEC = 2.5;

/** Only the crackles: Deep Rumble makes the roar of the fire, and Night Wind the air around it. */
export const createCrackle: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const embers = sources.doubled(buffers.embers);
  const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4500, Q: -3 });
  const output = new GainNode(ctx, { gain: 0.258 });
  embers.connect(soften).connect(output);

  const pending = new Set<AudioBufferSourceNode>();
  let nextPop = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  function schedulePop(when: number) {
    const buffer = buffers.pops[Math.floor(random() * buffers.pops.length)];
    const source = new AudioBufferSourceNode(ctx, { buffer });
    const gain = new GainNode(ctx, { gain: popLevel(random) });
    source.connect(gain).connect(soften);
    pending.add(source);
    source.onended = () => {
      pending.delete(source);
      gain.disconnect();
    };
    source.start(when);
  }

  function fillUntil(end: number) {
    // After a delay, carry on from now instead of replaying what was missed.
    if (nextPop < ctx.currentTime) nextPop = ctx.currentTime + popGap(random);
    for (; nextPop < end; nextPop += popGap(random)) schedulePop(nextPop);
  }

  return {
    output,
    stages: { 'Faint crackles': embers },
    start(when) {
      sources.start(when);
      nextPop = when + popGap(random);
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
      for (const source of pending) source.stop(when);
    },
    dispose() {
      clearInterval(timer);
      output.disconnect();
    },
  };
};
