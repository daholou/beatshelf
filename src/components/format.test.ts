import { expect, test } from 'vitest';
import { clock, depthText, panText, percent } from './format.ts';

test('values are shown in plain words', () => {
  expect(percent(0.256)).toBe('26%');
  expect(panText(0)).toBe('Center');
  expect(panText(-0.001)).toBe('Center');
  expect(panText(-0.3)).toBe('30% left');
  expect(panText(1)).toBe('100% right');
  expect(depthText(0.7)).toBe('70% near');
});

test('the time left reads like a clock', () => {
  expect([0, 9, 65, 899, 3599, 3600].map(clock)).toEqual([
    '0:00',
    '0:09',
    '1:05',
    '14:59',
    '59:59',
    '1:00:00',
  ]);
});
