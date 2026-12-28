import { clamp } from '../audio/params.ts';

const DECIDE_AFTER_PX = 8;

/** What a finger that has moved this far is doing, or undefined while it is too early to tell. */
export function touchIntent(dx: number, dy: number): 'slide' | 'scroll' | undefined {
  if (Math.hypot(dx, dy) < DECIDE_AFTER_PX) return undefined;
  return Math.abs(dx) > Math.abs(dy) ? 'slide' : 'scroll';
}

/** The value after dragging by `px` pixels along a track, in steps of 0.01. */
export function valueAfterDrag(value: number, px: number, trackPx: number, min = 0, max = 1): number {
  const next = Math.round((value + (px / trackPx) * (max - min)) * 100) / 100;
  return clamp(next, min, max);
}
