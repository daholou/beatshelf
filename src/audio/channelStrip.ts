import type { LayerState } from '../state/mix.ts';
import { clamp, cutoffFromDepth, gainFromDepth, gainFromVolume } from './params.ts';
import { glide } from './smoothing.ts';
import type { ChannelStrip } from './types.ts';

/** Volume, mute, pan and depth: the same for every layer. */
export function createChannelStrip(
  ctx: BaseAudioContext,
  initial: Omit<LayerState, 'id'>,
): ChannelStrip {
  let { volume, muted, depth } = initial;
  const gainValue = () => gainFromVolume(volume) * gainFromDepth(depth) * (muted ? 0 : 1);

  const filter = new BiquadFilterNode(ctx, {
    type: 'lowpass',
    frequency: cutoffFromDepth(depth),
    Q: -3,
  });
  const panner = new StereoPannerNode(ctx, { pan: clamp(initial.pan, -1, 1) });
  const gain = new GainNode(ctx, { gain: gainValue() });
  filter.connect(panner).connect(gain);

  return {
    input: filter,
    output: gain,
    setVolume(next) {
      volume = next;
      glide(ctx, gain.gain, gainValue());
    },
    setMuted(next) {
      muted = next;
      glide(ctx, gain.gain, gainValue());
    },
    setPan(next) {
      glide(ctx, panner.pan, clamp(next, -1, 1));
    },
    setDepth(next) {
      depth = next;
      glide(ctx, filter.frequency, cutoffFromDepth(depth));
      glide(ctx, gain.gain, gainValue());
    },
    dispose() {
      gain.disconnect();
    },
  };
}
