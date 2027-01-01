import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createPalm: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx, { gain: 0.104 });
  const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4000, Q: -3 });
  const leaves = sources.doubled(buffers.leaves);
  leaves.connect(soften).connect(output);
  modulate(ctx, sources.loop(buffers.drift), 0.031, output.gain);

  return {
    output,
    stages: { 'Raw leaves': leaves },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
