import type { Random } from './random.ts';

export interface Sources {
  /** Plays a buffer forever, from a random position. */
  loop(buffer: AudioBuffer, speed?: number): AudioNode;
  /** Two loops at different speeds, which hides the repetition of a short buffer. */
  doubled(buffer: AudioBuffer): AudioNode;
  oscillator(type: OscillatorType, frequency: number, detune?: number): OscillatorNode;
  start(when: number): void;
  stop(when: number): void;
}

/** Creates the sound sources of one layer, so they start and stop together. */
export function createSources(ctx: BaseAudioContext, random: Random): Sources {
  const loops: { node: AudioBufferSourceNode; offset: number }[] = [];
  const oscillators: OscillatorNode[] = [];

  const loop = (buffer: AudioBuffer, speed = 1) => {
    const node = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: speed });
    loops.push({ node, offset: random() * buffer.duration });
    return node;
  };

  return {
    loop,
    doubled(buffer) {
      const sum = new GainNode(ctx, { gain: 0.7 });
      loop(buffer).connect(sum);
      loop(buffer, 0.83).connect(sum);
      return sum;
    },
    oscillator(type, frequency, detune = 0) {
      const node = new OscillatorNode(ctx, { type, frequency, detune });
      oscillators.push(node);
      return node;
    },
    start(when) {
      for (const { node, offset } of loops) node.start(when, offset);
      for (const node of oscillators) node.start(when);
    },
    stop(when) {
      for (const { node } of loops) node.stop(when);
      for (const node of oscillators) node.stop(when);
    },
  };
}

/** Lets a slow movement push a setting up and down by `amount`. */
export function modulate(
  ctx: BaseAudioContext,
  movement: AudioNode,
  amount: number,
  param: AudioParam,
): void {
  movement.connect(new GainNode(ctx, { gain: amount })).connect(param);
}
