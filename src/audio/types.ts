import type { MixState } from '../state/mix.ts';
import type { Random } from './random.ts';

export interface SharedBuffers {
  pink: AudioBuffer;
  brown: AudioBuffer;
  drops: AudioBuffer;
  gust: AudioBuffer;
  drift: AudioBuffer;
  flicker: AudioBuffer;
  snaps: AudioBuffer[];
}

export interface LayerGenerator {
  readonly output: AudioNode;
  /** Points inside the recipe that the listening page can play on their own. */
  readonly stages: Readonly<Record<string, AudioNode>>;
  start(when: number): void;
  stop(when: number): void;
  dispose(): void;
}

export type LayerFactory = (
  ctx: BaseAudioContext,
  buffers: SharedBuffers,
  random: Random,
) => LayerGenerator;

export interface ChannelStrip {
  readonly input: AudioNode;
  readonly output: AudioNode;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  setPan(pan: number): void;
  setDepth(depth: number): void;
  dispose(): void;
}

export interface EngineStatus {
  playing: boolean;
  masterMuted: boolean;
}

export interface AudioEngine {
  /** Must be called from a user gesture. */
  play(): Promise<void>;
  pause(): void;
  /** Safe to call before the first play(). */
  applyMix(mix: MixState): void;
  setMasterMuted(muted: boolean): void;
  /** Returns the same object until something changes. */
  getStatus(): EngineStatus;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}
