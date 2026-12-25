import { SAMPLE_RATE, type Samples } from '../audio/buffers.ts';
import { createFlurry, flurryGap } from '../audio/layers/flurries.ts';
import type { Random } from '../audio/random.ts';
import { createSources, modulate } from '../audio/sources.ts';
import type { LayerFactory } from '../audio/types.ts';
import type { LayerId } from '../state/mix.ts';

const LOOP_SEC = 40;

/** The same crackles and rules as the app, but drawn once into a loop. */
function crackleLoop(snaps: Samples[], random: Random): Samples {
  const out = new Float32Array(LOOP_SEC * SAMPLE_RATE);
  for (let time = flurryGap(random); time < LOOP_SEC; time += flurryGap(random)) {
    for (const { offset, level } of createFlurry(random)) {
      const start = Math.round((time + offset) * SAMPLE_RATE);
      const snap = snaps[Math.floor(random() * snaps.length)];
      snap.forEach((value, i) => (out[(start + i) % out.length] += value * level));
    }
  }
  return out;
}

/** Campfire as the comparison page played it: crackles repeat every 40 seconds. */
const createLoopedCrackle: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx);

  const samples = crackleLoop(buffers.snaps.map((snap) => snap.getChannelData(0)), random);
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: SAMPLE_RATE });
  buffer.copyToChannel(samples, 0);
  sources
    .loop(buffer)
    .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4000, Q: -3 }))
    .connect(new GainNode(ctx, { gain: 0.73 }))
    .connect(output);

  const flicker = new GainNode(ctx, { gain: 0.7 });
  sources
    .doubled(buffers.brown)
    .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 350, Q: -3 }))
    .connect(flicker)
    .connect(new GainNode(ctx, { gain: 0.3 }))
    .connect(output);
  modulate(ctx, sources.loop(buffers.flicker), 0.3, flicker.gain);

  return {
    output,
    stages: {},
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};

/** Other versions of a recipe, to compare with the one in the app. Remove them once decided. */
export const VARIANTS: Partial<Record<LayerId, Record<string, LayerFactory>>> = {
  crackle: { 'Looped, as you chose it': createLoopedCrackle },
};
