import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

/** Decibels between the calmest and the strongest moment of the gusts. */
const GUST_RANGE = 11;

/** Turns a movement from -1 to 1 into a gain. Even steps sound even, because we hear loudness in decibels. */
const GUST_CURVE = Float32Array.from({ length: 257 }, (_, i) => 10 ** ((GUST_RANGE * (i / 256 - 1)) / 20));

export const createWind: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx, { gain: 0.71 });

  // Long rises and falls, with smaller and faster ones on top.
  const movement = new GainNode(ctx);
  sources.loop(buffers.drift, 0.55).connect(movement);
  sources.loop(buffers.gust).connect(new GainNode(ctx, { gain: 0.22 })).connect(movement);

  // Part of the noise is the same in both ears and the rest is not: wide, but still one wind.
  const noise = new ChannelMergerNode(ctx, { numberOfInputs: 2 });
  const shared = new GainNode(ctx, { gain: 0.6 });
  sources.loop(buffers.pink).connect(shared);
  [0.93, 0.81].forEach((speed, ear) => {
    sources.loop(buffers.pink, speed).connect(new GainNode(ctx, { gain: 0.8 })).connect(noise, 0, ear);
    shared.connect(noise, 0, ear);
  });

  // The steady air between the gusts.
  const airBody = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 110, Q: -3 });
  const airTop = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 380, Q: -3 });
  const air = new GainNode(ctx, { gain: 0.33 });
  noise.connect(airBody).connect(airTop).connect(air).connect(output);

  // The gusts. One movement drives both settings, so stronger gusts are also brighter.
  const gustBody = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 190, Q: -3 });
  const gustTop = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 560, Q: -3 });
  const gusts = new GainNode(ctx, { gain: 0 });
  modulate(ctx, movement, 500, gustTop.detune);
  movement.connect(new WaveShaperNode(ctx, { curve: GUST_CURVE })).connect(gusts.gain);
  noise.connect(gustBody).connect(gustTop).connect(gusts).connect(output);

  return {
    output,
    stages: { 'Raw noise': noise, 'Steady air': air, Gusts: gusts },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
