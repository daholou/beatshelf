const DECIDE_AFTER_PX = 8;

/** What a finger that has moved this far is doing, or undefined while it is too early to tell. */
export function touchIntent(dx: number, dy: number): 'slide' | 'scroll' | undefined {
  if (Math.hypot(dx, dy) < DECIDE_AFTER_PX) return undefined;
  return Math.abs(dx) > Math.abs(dy) ? 'slide' : 'scroll';
}

/** The volume after dragging sideways by `dx` pixels, in steps of 1%. */
export function volumeAfterDrag(volume: number, dx: number, trackPx: number): number {
  const next = Math.round((volume + dx / trackPx) * 100) / 100;
  return Math.min(1, Math.max(0, next));
}
