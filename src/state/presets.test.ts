import { expect, test } from 'vitest';
import { changeLayer } from './mix.ts';
import { DEFAULT_MIX, matchingPreset, PRESETS } from './presets.ts';
import { decodeMix, encodeMix } from './urlState.ts';

test('a preset is recognized, also after a trip through a link or with another theme', () => {
  for (const { id, mix } of PRESETS) {
    expect(matchingPreset(mix)?.id).toBe(id);
    expect(matchingPreset(decodeMix(encodeMix(mix)).mix)?.id).toBe(id);
    expect(matchingPreset({ ...mix, theme: 'ember' })?.id).toBe(id);
  }
});

test('a mix that sounds different matches no preset', () => {
  expect(matchingPreset(changeLayer(DEFAULT_MIX, 'rain', { pan: 0.1 }))).toBeUndefined();
  expect(matchingPreset({ ...DEFAULT_MIX, masterVolume: 0.5 })).toBeUndefined();
});
