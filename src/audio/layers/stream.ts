import { createSources } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

export const createStream: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx, { gain: 0.38 });

  const bubbles = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 4000, Q: -3 });
  sources.doubled(buffers.bubbles).connect(bubbles).connect(output);

  // The steady flow. Part of the noise is the same in both ears: wide, but still one stream.
  const noise = new ChannelMergerNode(ctx, { numberOfInputs: 2 });
  const shared = new GainNode(ctx, { gain: 0.5 });
  sources.loop(buffers.pink).connect(shared);
  [0.93, 0.81].forEach((speed, ear) => {
    sources.loop(buffers.pink, speed).connect(new GainNode(ctx, { gain: 0.87 })).connect(noise, 0, ear);
    shared.connect(noise, 0, ear);
  });
  // Kept dull: with a higher top, it is heard as a hiss behind the bubbles.
  const body = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 500, Q: -3 });
  const top = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1500, Q: -3 });
  const flow = new GainNode(ctx, { gain: 0.66 });
  noise.connect(body).connect(top).connect(flow).connect(output);

  return {
    output,
    stages: { Bubbles: bubbles, Flow: flow },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
