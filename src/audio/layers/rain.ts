import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createRain: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx);

  const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2400, Q: -3 });
  const drops = new GainNode(ctx, { gain: 0.153 });
  sources.doubled(buffers.drops).connect(soften).connect(drops).connect(output);

  // Two places in the same noise, one per ear, so the wash is as wide as the drops.
  const noise = new ChannelMergerNode(ctx, { numberOfInputs: 2 });
  sources.loop(buffers.pink).connect(noise, 0, 0);
  sources.loop(buffers.pink, 0.91).connect(noise, 0, 1);
  const dull = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1100, Q: -4 });
  const removeRumble = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 270, Q: -3 });
  const wash = new GainNode(ctx, { gain: 0.107 });
  noise.connect(dull).connect(removeRumble).connect(wash).connect(output);
  modulate(ctx, sources.loop(buffers.drift), 0.027, wash.gain);

  return {
    output,
    stages: { 'Raw noise': noise, Wash: wash, Drops: drops },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
