import { createSources, modulate } from '../sources.ts';
import type { LayerFactory } from '../types.ts';

/** How long the foam follows the body of the wave. */
const FOAM_DELAY_SEC = 1.4;

export const createOcean: LayerFactory = (ctx, buffers, random) => {
  const sources = createSources(ctx, random);
  const output = new GainNode(ctx);
  const swell = sources.loop(buffers.swell);
  const noise = sources.doubled(buffers.pink);

  // Too deep to hear, but it would use up the room below the limiter.
  const removeRumble = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 60, Q: -3 });
  // One swell drives both, so a bigger wave is also brighter.
  const tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 350, Q: -3 });
  const body = new GainNode(ctx, { gain: 0.12 });
  noise.connect(removeRumble).connect(tone).connect(body).connect(output);
  modulate(ctx, swell, 900, tone.frequency);
  modulate(ctx, swell, 0.6, body.gain);

  // The hiss of the water running back.
  const thin = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 1200, Q: -3 });
  const soften = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3500, Q: -3 });
  const foam = new GainNode(ctx, { gain: 0 });
  noise.connect(thin).connect(soften).connect(foam).connect(output);
  const later = new DelayNode(ctx, { delayTime: FOAM_DELAY_SEC, maxDelayTime: FOAM_DELAY_SEC });
  modulate(ctx, swell.connect(later), 0.3, foam.gain);

  return {
    output,
    stages: { 'Body of the waves': body, Foam: foam },
    start: sources.start,
    stop: sources.stop,
    dispose: () => output.disconnect(),
  };
};
