import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createDrone: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const tones = new GainNode(ctx, { gain: 0.3 });
  sources.oscillator('sine', 110).connect(tones);
  sources.oscillator('sine', 55).connect(tones);

  // Kept quiet: at equal level, two nearly identical tones make a tiring pulse.
  const second = sources.oscillator('triangle', 110, 5);
  second.connect(new GainNode(ctx, { gain: 0.2 })).connect(tones);
  modulate(ctx, sources.loop(buffers.drift), 4, second.detune);

  const output = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 400, Q: 1 });
  tones.connect(output);

  return {
    output,
    stages: { 'Raw tones': tones },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
