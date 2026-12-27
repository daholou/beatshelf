import { expect, test } from 'vitest';
import { LAYERS } from '../audio/layers/index.ts';
import { LAYER_IDS } from './mix.ts';
import { DEFAULT_MIX } from './presets.ts';

test('the default mix has every layer, in order', () => {
  expect(DEFAULT_MIX.layers.map(({ id }) => id)).toEqual([...LAYER_IDS]);
});

test('the default mix is Library Rain', () => {
  const audible = DEFAULT_MIX.layers.filter(({ volume }) => volume > 0);
  expect(audible.map(({ id, volume }) => [id, volume])).toEqual([
    ['rain', 0.6],
    ['brown', 0.25],
  ]);
  expect(DEFAULT_MIX).toMatchObject({ v: 1, masterVolume: 0.8, theme: 'moss' });
});

test('every layer in the mix has a recipe', () => {
  expect(LAYERS.map(({ id }) => id)).toEqual([...LAYER_IDS]);
});
