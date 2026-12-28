import { expect, test } from 'vitest';
import { touchIntent, valueAfterDrag } from './touchDrag.ts';

test('a finger slides or scrolls only once it has clearly moved', () => {
  expect(touchIntent(5, -5)).toBeUndefined();
  expect(touchIntent(-9, 4)).toBe('slide');
  expect(touchIntent(4, -9)).toBe('scroll');
  expect(touchIntent(7, 7)).toBe('scroll');
});

test('dragging moves the value by the same share of the track, within its range', () => {
  expect(valueAfterDrag(0.25, 50, 200)).toBe(0.5);
  expect(valueAfterDrag(0.25, -1, 300)).toBe(0.25);
  expect(valueAfterDrag(0.9, 500, 200)).toBe(1);
  expect(valueAfterDrag(0.1, -500, 200)).toBe(0);
  expect(valueAfterDrag(0, 50, 200, -1, 1)).toBe(0.5);
  expect(valueAfterDrag(0, -500, 200, -1, 1)).toBe(-1);
});
