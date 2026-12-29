import type { MixState } from '../state/mix.ts';
import type { Random } from './random.ts';

export interface SharedBuffers {
  pink: AudioBuffer;
  brown: AudioBuffer;
  taps: AudioBuffer;
  gust: AudioBuffer;
  drift: AudioBuffer;
  flicker: AudioBuffer;
  swell: AudioBuffer;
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
  /** Seconds until the sleep timer pauses the sound, updated once per second. null without a timer. */
  sleepRemainingSec: number | null;
}

export interface AnalyserData {
  /** How much sound there is at each frequency, from low to high: 0..255, on a decibel scale. */
  bins: Uint8Array<ArrayBuffer>;
  /** The width of each bin in Hz. 0 before the first play(). */
  binHz: number;
}

export interface AudioEngine {
  /** Must be called from a user gesture. */
  play(): Promise<void>;
  pause(): void;
  /** Safe to call before the first play(). */
  applyMix(mix: MixState): void;
  setMasterMuted(muted: boolean): void;
  /** Fades out and pauses after this many minutes. Replaces a running timer. Only works while playing. */
  startSleepTimer(minutes: number): void;
  /** Also brings the sound back if it was already fading. */
  cancelSleepTimer(): void;
  /** The whole mix at this instant, as sent to the speakers. Reuses the same array each call. */
  getAnalyserData(): AnalyserData;
  /** Returns the same object until something changes. */
  getStatus(): EngineStatus;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}
