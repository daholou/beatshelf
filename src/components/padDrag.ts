import { panFromX, xFromPan } from '../audio/params.ts';
import { valueAfterDrag } from './touchDrag.ts';

export interface Place {
  /** -1 (left) .. 1 (right) */
  pan: number;
  /** 0 (far) .. 1 (near) */
  depth: number;
}

/** Where a place sits on the pad, from its top left corner (0..1). Near is at the top. */
export function padPosition({ pan, depth }: Place): { x: number; y: number } {
  return { x: xFromPan(pan), y: 1 - depth };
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
    depth: valueAfterDrag(start.depth, -dy, heightPx),
  };
}
