import { gainFromVolume } from './params.ts';
import { glide } from './smoothing.ts';

/** Layers leave headroom for sudden peaks such as crackles. This brings the mix to a normal level. */
const BOOST = 4;

export interface MasterChain {
  readonly input: AudioNode;
  /** What the speakers get, for the visualizer to observe. */
  readonly output: AudioNode;
  setLevel(volume: number, muted: boolean): void;
  /** Fades the whole mix to 0 (silent) or 1. */
  fadeTo(target: 0 | 1): void;
  /** Plans a slow fade to silence, on the audio clock. */
  planFadeOut(startsAt: number, endsAt: number): void;
  /** Drops the planned fade, or stops it where it is. Follow with fadeTo(). */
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
    threshold: -15,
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
      fade.gain.setValueAtTime(1, startsAt);
      fade.gain.linearRampToValueAtTime(0, endsAt);
    },
    dropPlannedFade() {
      const { value } = fade.gain;
      fade.gain.cancelScheduledValues(ctx.currentTime);
      fade.gain.setValueAtTime(value, ctx.currentTime);
    },
  };
}
