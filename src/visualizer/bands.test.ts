import { expect, test } from 'vitest';
import { energyBetween, glowFromSound } from './bands.ts';

/** 1024 bins of 20 Hz, silent except for the given ones. */
function sound(values: Record<number, number>) {
  const bins = new Uint8Array(1024);
  for (const [bin, value] of Object.entries(values)) bins[Number(bin)] = value;
  return { bins, binHz: 20 };
}

test('energy is in decibels, and equal bins add up', () => {
  expect(energyBetween(sound({ 5: 255 }), 20, 250)).toBeCloseTo(-30);
  expect(energyBetween(sound({ 5: 255, 6: 255 }), 20, 250)).toBeCloseTo(-27, 1);
});

test('only bins inside the range count', () => {
  const outside = sound({ 0: 255, 13: 255, 500: 255 });
  expect(energyBetween(outside, 20, 250)).toBe(-Infinity);
  expect(energyBetween(outside, 0, 20000)).toBeGreaterThan(-30);
});

test('the glow is dark in silence and before the first play, and grows with the bass', () => {
  expect(glowFromSound({ bins: new Uint8Array(0), binHz: 0 })).toBe(0);
  expect(glowFromSound(sound({}))).toBe(0);
  const quiet = glowFromSound(sound({ 5: 180 }));
  const loud = glowFromSound(sound({ 5: 240 }));
  expect(quiet).toBeGreaterThan(0);
  expect(loud).toBeGreaterThan(quiet);
  expect(glowFromSound(sound({ 3: 255, 4: 255, 5: 255, 6: 255, 7: 255, 8: 255, 9: 255 }))).toBe(1);
});
