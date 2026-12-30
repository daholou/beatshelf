import { expect, test } from 'vitest';
import { handleSize, padPosition, placeAfterDrag, seatHandles } from './padDrag.ts';

test('left is on the left, and far is at the top', () => {
  expect(padPosition({ pan: -1, depth: 0 })).toEqual({ x: 0, y: 0 });
  expect(padPosition({ pan: 1, depth: 1 })).toEqual({ x: 1, y: 1 });
  expect(padPosition({ pan: 0, depth: 0.5 })).toEqual({ x: 0.5, y: 0.5 });
});

test('a handle follows the pointer exactly', () => {
  const start = { pan: -0.5, depth: 0.25 };
  const from = padPosition(start);
  const to = padPosition(placeAfterDrag(start, 100, 50, 200, 200));
  expect(to.x - from.x).toBeCloseTo(0.5);
  expect(to.y - from.y).toBeCloseTo(0.25);
});

test('a handle stays on the pad', () => {
  const start = { pan: 0, depth: 0.7 };
  expect(placeAfterDrag(start, 900, 900, 200, 200)).toEqual({ pan: 1, depth: 1 });
  expect(placeAfterDrag(start, -900, -900, 200, 200)).toEqual({ pan: -1, depth: 0 });
});

test('nearer handles are larger', () => {
  expect([0, 0.5, 1].map(handleSize)).toEqual([34, 43, 52]);
});

const at = (id: string, pan = 0, depth = 0.7) => ({ id, pan, depth });
const offsets = (seats: ReturnType<typeof seatHandles>) => seats.map(({ offset }) => offset);
const three = seatHandles([at('a'), at('b'), at('c')], []);

test('handles in exactly the same spot start in a centered row', () => {
  expect(offsets(three)).toEqual([-1, 0, 1]);
  expect(offsets(seatHandles([at('a'), at('b', 0.01), at('c'), at('d', 0, 0.5)], []))).toEqual([-0.5, 0, 0.5, 0]);
});

test('moving one handle leaves the others where they are', () => {
  const [a, b, c] = seatHandles([at('a', 0.3), at('b'), at('c')], three);
  expect(a).toMatchObject({ offset: 0, first: 0, last: 0 });
  expect([b, c]).toEqual(three.slice(1));
  // A second one leaves, then the last keeps its seat too.
  expect(seatHandles([at('c')], [a, b, c])).toEqual([c]);
});

test('a newcomer takes the free seat nearest the spot', () => {
  const left = seatHandles([at('a'), at('c')], three);
  expect(seatHandles([at('a'), at('d'), at('c')], left)).toMatchObject([
    { id: 'a', offset: -1 },
    { id: 'd', offset: 0 },
    { id: 'c', offset: 1 },
  ]);
  const more = seatHandles([at('a'), at('b'), at('c'), at('d'), at('e')], three);
  expect(offsets(more)).toEqual([-1, 0, 1, 2, -2]);
  expect(more.every(({ first, last }) => first === -2 && last === 2)).toBe(true);
  const two = seatHandles([at('a'), at('b')], []);
  expect(offsets(seatHandles([at('a'), at('b'), at('c')], two))).toEqual([-0.5, 0.5, 1.5]);
});
