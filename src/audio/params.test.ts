import { describe, expect, test } from 'vitest';
import { cutoffFromDepth, gainFromDepth, gainFromVolume, panFromX, xFromPan } from './params.ts';

describe('gainFromVolume', () => {
  test('keeps silence and full volume exact', () => {
    expect(gainFromVolume(0)).toBe(0);
    expect(gainFromVolume(1)).toBe(1);
  });
  test('follows the curve in between', () => expect(gainFromVolume(0.5)).toBeCloseTo(0.2176, 4));
  test('clamps out-of-range input', () => {
    expect(gainFromVolume(-1)).toBe(0);
    expect(gainFromVolume(2)).toBe(1);
  });
});

describe('depth', () => {
  test('far is half as loud, near is unchanged', () => {
    expect(gainFromDepth(0)).toBe(0.5);
    expect(gainFromDepth(1)).toBe(1);
    expect(gainFromDepth(5)).toBe(1);
  });
  test('cutoff goes from 350 Hz to 18000 Hz', () => {
    expect(cutoffFromDepth(0)).toBe(350);
    expect(cutoffFromDepth(1)).toBeCloseTo(18000, 6);
    expect(cutoffFromDepth(0.5)).toBeCloseTo(Math.sqrt(350 * 18000), 6);
    expect(cutoffFromDepth(-3)).toBe(350);
  });
});

describe('pan', () => {
  test('maps the pad edges and centre', () => {
    expect([0, 0.5, 1].map(panFromX)).toEqual([-1, 0, 1]);
    expect([-1, 0, 1].map(xFromPan)).toEqual([0, 0.5, 1]);
  });
  test('round-trips', () => expect(xFromPan(panFromX(0.3))).toBeCloseTo(0.3, 10));
  test('clamps out-of-range input', () => {
    expect(panFromX(9)).toBe(1);
    expect(xFromPan(-9)).toBe(0);
  });
});
