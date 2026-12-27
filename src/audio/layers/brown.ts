import { createSources } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createBrown: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const noise = sources.doubled(buffers.brown);
  const output = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 220, Q: 1 });
  noise.connect(output);

  return {
    output,
    stages: { 'Raw noise': noise },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
