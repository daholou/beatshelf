import { createSources } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

/** Decibels between the quiet water and the biggest wave. */
const WAVE_RANGE = 17;

/** Turns a wave from 0 to 1 into a gain. Even steps sound even, because we hear loudness in decibels. */
const WAVE_CURVE = Float32Array.from({ length: 513 }, (_, i) => {
  const height = Math.max(0, i / 256 - 1); // the curve starts at -1, which waves never reach
  return 10 ** ((WAVE_RANGE * (height - 1)) / 20);
});

export const createOcean: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx, { gain: 0.645 });
  const swell = new ChannelSplitterNode(ctx, { numberOfOutputs: 2 });
  sources.loop(buffers.swell).connect(swell);

  // Most of the noise is the same in both ears: wide, but still one wave.
  const shared = new GainNode(ctx, { gain: 0.88 });
  sources.loop(buffers.pink).connect(shared);

  // Each ear has its own wave, because a wave breaks along the beach, not everywhere at once.
  const ears = new ChannelMergerNode(ctx, { numberOfInputs: 2 });
  [0.93, 0.81].forEach((speed, ear) => {
    const noise = new GainNode(ctx);
    shared.connect(noise);
    sources.loop(buffers.pink, speed).connect(new GainNode(ctx, { gain: 0.47 })).connect(noise);
    const body = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 110, Q: -3 });
    const top = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1200, Q: -3 });
    const wave = new GainNode(ctx, { gain: 0 });
    // One wave drives both settings, so a bigger wave is also a little brighter.
    swell.connect(new GainNode(ctx, { gain: 400 }), ear).connect(top.detune);
    swell.connect(new WaveShaperNode(ctx, { curve: WAVE_CURVE }), ear).connect(wave.gain);
    noise.connect(body).connect(top).connect(wave).connect(ears, 0, ear);
  });
  ears.connect(output);

  return {
    output,
    stages: { 'Raw noise': shared },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
