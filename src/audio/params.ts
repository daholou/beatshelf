const MIN_CUTOFF_HZ = 350;
const MAX_CUTOFF_HZ = 18000;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Slider position (0..1) to gain. The curve gives fine control at quiet levels. */
export function gainFromVolume(volume: number): number {
  return clamp(volume, 0, 1) ** 2.2;
}

/** Far sounds are quieter: half the gain at depth 0, unchanged at depth 1. */
export function gainFromDepth(depth: number): number {
  return 0.5 + 0.5 * clamp(depth, 0, 1);
}

/** Far sounds are duller: depth (0 far .. 1 near) to a lowpass cutoff in Hz. */
export function cutoffFromDepth(depth: number): number {
  return MIN_CUTOFF_HZ * (MAX_CUTOFF_HZ / MIN_CUTOFF_HZ) ** clamp(depth, 0, 1);
}

/** Pad position (0 left .. 1 right) to pan (-1..1). */
export function panFromX(x: number): number {
  return clamp(x, 0, 1) * 2 - 1;
}

/** Pan (-1..1) to pad position (0..1). */
export function xFromPan(pan: number): number {
  return (clamp(pan, -1, 1) + 1) / 2;
}
