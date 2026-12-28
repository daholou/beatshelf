import type { AnalyserData } from '../audio/types.ts';
import { clamp } from '../audio/params.ts';

/** What the analyser's bytes stand for: 0 is -100 dB, 255 is -30 dB. */
const MIN_DB = -100;
const MAX_DB = -30;

const BASS_HZ = [20, 250] as const;
/** Measured with the app's sounds: a faint mix, and the loudest one. */
const GLOW_FROM_DB = -60;
const GLOW_FULL_DB = -22;

/** The energy between two frequencies, in decibels. -Infinity if there is none. */
export function energyBetween({ bins, binHz }: AnalyserData, fromHz: number, toHz: number): number {
  if (binHz <= 0) return -Infinity;
  const last = Math.min(bins.length - 1, Math.floor(toHz / binHz));
  let energy = 0;
  for (let bin = Math.ceil(fromHz / binHz); bin <= last; bin++) {
    if (bins[bin] > 0) energy += 10 ** ((MIN_DB + (bins[bin] / 255) * (MAX_DB - MIN_DB)) / 10);
  }
  return 10 * Math.log10(energy);
}

/** How bright the glow should be (0..1), from the low sounds being played. */
export function glowFromSound(data: AnalyserData): number {
  const energy = energyBetween(data, ...BASS_HZ);
  return clamp((energy - GLOW_FROM_DB) / (GLOW_FULL_DB - GLOW_FROM_DB), 0, 1);
}
