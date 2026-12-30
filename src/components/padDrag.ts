import { panFromX, xFromPan } from '../audio/params.ts';
import { valueAfterDrag } from './touchDrag.ts';

export interface Place {
  /** -1 (left) .. 1 (right) */
  pan: number;
  /** 0 (far) .. 1 (near) */
  depth: number;
}

/** Where a place sits on the ground of the scene, from its top left corner (0..1). Far is at the top. */
export function padPosition({ pan, depth }: Place): { x: number; y: number } {
  return { x: xFromPan(pan), y: depth };
}

/** The place after dragging a handle by this many pixels, on a pad of this size. */
export function placeAfterDrag(
  start: Place,
  dx: number,
  dy: number,
  widthPx: number,
  heightPx: number,
): Place {
  return {
    pan: valueAfterDrag(start.pan, dx, widthPx, panFromX(0), panFromX(1)),
    depth: valueAfterDrag(start.depth, dy, heightPx),
  };
}

/** Width of a handle in pixels. Nearer sounds look larger. */
export function handleSize(depth: number): number {
  return 34 + 18 * depth;
}

/** For each place, how many share exactly that spot, and which of them it is. */
export function fanOut(places: readonly Place[]): { index: number; count: number }[] {
  const spots = new Map<string, number>();
  const indexes = places.map(({ pan, depth }) => {
    const spot = `${pan}/${depth}`;
    const index = spots.get(spot) ?? 0;
    spots.set(spot, index + 1);
    return { spot, index };
  });
  return indexes.map(({ spot, index }) => ({ index, count: spots.get(spot) ?? 1 }));
}
