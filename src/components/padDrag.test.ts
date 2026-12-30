import { expect, test } from 'vitest';
import { fanOut, handleSize, padPosition, placeAfterDrag } from './padDrag.ts';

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

test('only handles in exactly the same spot are fanned out', () => {
  const spot = { pan: 0, depth: 0.7 };
  expect(fanOut([spot, { pan: 0.01, depth: 0.7 }, spot, { pan: 0, depth: 0.5 }, spot])).toEqual([
    { index: 0, count: 3 },
    { index: 0, count: 1 },
    { index: 1, count: 3 },
    { index: 0, count: 1 },
    { index: 2, count: 3 },
  ]);
});
