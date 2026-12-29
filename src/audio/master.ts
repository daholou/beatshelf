import { gainFromVolume } from './params.ts';
import { glide } from './smoothing.ts';

/** Layers leave headroom for sudden peaks such as crackles. This brings the mix to a normal level. */
const BOOST = 3.6;

/** The planned fade is a chain of short glides, this far apart. */
const FADE_STEP_SEC = 0.25;

export interface MasterChain {
  readonly input: AudioNode;
  /** What the speakers get, for the visualizer to observe. */
  readonly output: AudioNode;
  setLevel(volume: number, muted: boolean): void;
  /** Fades the whole mix to 0 (silent) or 1. */
  fadeTo(target: 0 | 1): void;
  /** Plans a slow fade to silence, on the audio clock. */
  planFadeOut(startsAt: number, endsAt: number): void;
  /** Drops what is left of the planned fade. Follow with fadeTo(). */
  dropPlannedFade(): void;
}

/** Master volume, fade and safety limiter, connected to the speakers. */
export function createMasterChain(
  ctx: BaseAudioContext,
  initial: { volume: number; muted: boolean; fade: 0 | 1 },
): MasterChain {
  const level = (volume: number, muted: boolean) =>
    muted ? 0 : gainFromVolume(volume) * BOOST;

  const master = new GainNode(ctx, { gain: level(initial.volume, initial.muted) });
  const fade = new GainNode(ctx, { gain: initial.fade });
  const limiter = new DynamicsCompressorNode(ctx, {
    threshold: -16,
    knee: 6,
    ratio: 20,
    attack: 0.001,
    release: 0.25,
  });
  master.connect(fade).connect(limiter).connect(ctx.destination);

  return {
    input: master,
    output: limiter,
    setLevel: (volume, muted) => glide(ctx, master.gain, level(volume, muted)),
    fadeTo: (target) => glide(ctx, fade.gain, target),
    planFadeOut(startsAt, endsAt) {
      // Not one long ramp: removing that while it runs makes the volume jump for an instant.
      const steps = Math.round((endsAt - startsAt) / FADE_STEP_SEC);
      for (let step = 0; step < steps; step++) {
        const at = startsAt + step * FADE_STEP_SEC;
        fade.gain.setTargetAtTime(1 - (step + 1) / steps, at, FADE_STEP_SEC);
      }
    },
    dropPlannedFade() {
      fade.gain.cancelScheduledValues(ctx.currentTime); // the current glide goes on
    },
  };
}
