import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createRain: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx);

  const noise = sources.doubled(buffers.pink);
  const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1235, Q: -4 });
  const softenMore = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4940, Q: -3 });
  const removeRumble = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 200, Q: 0 });
  const wash = new GainNode(ctx, { gain: 0.84 });
  noise.connect(soften).connect(softenMore).connect(removeRumble).connect(wash).connect(output);

  const drift = sources.loop(buffers.drift);
  modulate(ctx, drift, 280, soften.frequency);
  modulate(ctx, drift, 0.16, wash.gain);

  const droplets = new GainNode(ctx, { gain: 0.4 });
  sources.doubled(buffers.drops).connect(droplets).connect(output);

  return {
    output,
    stages: { 'Raw noise': noise, Wash: wash, Droplets: droplets },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
