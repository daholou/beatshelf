import { expect, test } from 'vitest';
import { padPosition, placeAfterDrag } from './padDrag.ts';

test('left is on the left, and near is at the top', () => {
  expect(padPosition({ pan: -1, depth: 1 })).toEqual({ x: 0, y: 0 });
  expect(padPosition({ pan: 1, depth: 0 })).toEqual({ x: 1, y: 1 });
  expect(padPosition({ pan: 0, depth: 0.5 })).toEqual({ x: 0.5, y: 0.5 });
});

test('a handle follows the pointer exactly', () => {
  const start = { pan: -0.5, depth: 0.25 };
  const from = padPosition(start);
  const to = padPosition(placeAfterDrag(start, 100, -50, 200, 200));
  expect(to.x - from.x).toBeCloseTo(0.5);
  expect(to.y - from.y).toBeCloseTo(-0.25);
});

test('a handle stays on the pad', () => {
  const start = { pan: 0, depth: 0.7 };
  expect(placeAfterDrag(start, 900, 900, 200, 200)).toEqual({ pan: 1, depth: 0 });
  expect(placeAfterDrag(start, -900, -900, 200, 200)).toEqual({ pan: -1, depth: 1 });
});
