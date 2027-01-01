import { expect, test } from 'vitest';
import { createI18n } from '../i18n/i18n.ts';
import { clock, depthText, panText, percent } from './format.ts';

test('values are shown in plain words', () => {
  const { t } = createI18n('en');
  expect(percent(t, 0.256)).toBe('26%');
  expect(panText(t, 0)).toBe('Center');
  expect(panText(t, -0.001)).toBe('Center');
  expect(panText(t, -0.3)).toBe('30% left');
  expect(panText(t, 1)).toBe('100% right');
  expect(depthText(t, 0.7)).toBe('70% near');
});

test('in French, a space that cannot break comes before %', () => {
  const { t } = createI18n('fr');
  expect(percent(t, 0.256)).toBe('26\u00a0%');
  expect(panText(t, -0.3)).toBe('30\u00a0% à gauche');
  expect(depthText(t, 0.7)).toBe('70\u00a0% près');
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
