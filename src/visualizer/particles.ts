import { clamp } from '../audio/params.ts';
import type { LayerId, MixState } from '../state/mix.ts';

/** One streak or ember. Positions are shares of the screen (0..1), with y = 0 at the top. */
export interface Particle {
  x: number;
  y: number;
  /** 0 (invisible) .. 1 */
  alpha: number;
}

/** A number from 0 to 1 that looks random but is always the same for the same input. */
function scatter(index: number, salt: number): number {
  const wave = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
}

/** Position within a repeating life (0..1), and how many lives came before. */
function life(index: number, seconds: number, lifeSec: number) {
  const lives = seconds / lifeSec + scatter(index, 1);
  const past = Math.floor(lives);
  return { progress: lives - past, past };
}

/** A streak falls in 1 to 1.8 s, then starts again somewhere else. */
export function streakAt(index: number, seconds: number): Particle {
  const { progress, past } = life(index, seconds, 1 + 0.8 * scatter(index, 2));
  return {
    x: scatter(index, 3 + past),
    y: progress * 1.2 - 0.1, // starts and ends off screen
    alpha: 0.35 + 0.65 * scatter(index, 4),
  };
}

/** An ember drifts up from the bottom in 6 to 11 s, swaying and fading out on the way. */
export function emberAt(index: number, seconds: number): Particle {
  const { progress, past } = life(index, seconds, 6 + 5 * scatter(index, 2));
  const height = 0.4 + 0.5 * scatter(index, 4 + past);
  const sway = 0.02 * Math.sin(progress * 9 + index);
  return {
    x: scatter(index, 3 + past) + sway,
    y: 1.02 - progress * height,
    alpha: Math.min(1, progress * 10) * (1 - progress),
  };
}

/** How visible particle number `index` is, so that they appear one by one as the level rises. */
export function presence(index: number, count: number, level: number): number {
  return clamp(level * count - index, 0, 1);
}

/** How strongly a layer shows (0..1): as loud as its sliders say, and nothing when muted. */
export function layerLevel(mix: MixState, id: LayerId, masterMuted: boolean): number {
  const layer = mix.layers.find((candidate) => candidate.id === id);
  if (!layer || layer.muted || masterMuted) return 0;
  return layer.volume * mix.masterVolume;
}
