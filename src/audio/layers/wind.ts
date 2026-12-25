import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createWind: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const noise = sources.doubled(buffers.pink);
  const tone = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 400, Q: 0.8 });
  const output = new GainNode(ctx, { gain: 0.75 });
  noise.connect(tone).connect(output);

  // One movement drives both, so stronger gusts are also brighter.
  const gust = sources.loop(buffers.gust);
  modulate(ctx, gust, 180, tone.frequency);
  modulate(ctx, gust, 0.25, output.gain);

  return {
    output,
    stages: { 'Raw noise': noise, 'Without volume gusts': tone },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
