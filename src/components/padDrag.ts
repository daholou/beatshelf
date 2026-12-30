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

/** Where a handle stands in the row of handles that share exactly the same spot. */
export interface Seat {
  id: string;
  spot: string;
  /** In steps from the spot itself. Negative is to the left. */
  offset: number;
  /** Offsets of both ends of the row. They stay when a handle leaves. */
  first: number;
  last: number;
}

/**
 * Seats every handle, in the same order. A handle that is still in the same spot keeps its previous seat,
 * so moving one never moves the others. A newcomer takes the free seat nearest the spot.
 * A new row is centered on its spot.
 */
export function seatHandles(places: readonly (Place & { id: string })[], previous: readonly Seat[]): Seat[] {
  const spots = places.map(({ pan, depth }) => `${pan}/${depth}`);
  const seats = places.map(({ id }, i) => previous.find((seat) => seat.id === id && seat.spot === spots[i]));

  for (const spot of new Set(spots)) {
    const row = seats.filter((seat) => seat?.spot === spot).filter((seat) => seat !== undefined);
    const newcomers = places.flatMap((_, i) => (spots[i] === spot && !seats[i] ? [i] : []));
    const offsets = row.map(({ offset }) => offset);
    for (const [n] of newcomers.entries()) {
      offsets.push(row.length > 0 ? freeOffset(row[0].first, offsets) : n - (newcomers.length - 1) / 2);
    }
    const first = Math.min(...offsets, ...row.map((seat) => seat.first));
    const last = Math.max(...offsets, ...row.map((seat) => seat.last));
    places.forEach(({ id }, i) => {
      if (spots[i] !== spot) return;
      const offset = seats[i]?.offset ?? offsets[row.length + newcomers.indexOf(i)];
      seats[i] = { id, spot, offset, first, last };
    });
  }
  return seats.filter((seat) => seat !== undefined);
}

/** The free offset nearest the spot, in line with the row's other seats. */
function freeOffset(first: number, taken: readonly number[]): number {
  let offset = first - Math.floor(first); // 0, or 0.5 in a row that started with an even number
  while (taken.includes(offset)) offset = offset > 0 ? -offset : 1 - offset;
  return offset;
}

/** CSS position of a seat: at x (0..1) plus its offset, with the whole row inside the scene. */
export function seatLeft(x: number, { offset, first, last }: Seat): string {
  const step = `min(4.125rem, ${100 / (last - first + 1)}%)`;
  return `calc(clamp(${-first} * ${step}, ${x * 100}%, 100% - ${last} * ${step}) + ${offset} * ${step})`;
}
