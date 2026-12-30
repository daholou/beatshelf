import { createSources } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createCrickets: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx, { gain: 0.15 });
  const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 5000, Q: -3 });
  sources.loop(buffers.chirps).connect(soften).connect(output);

  return {
    output,
    stages: {},
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
