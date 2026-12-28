import { expect, test } from 'vitest';
import { LAYERS } from '../audio/layers/index.ts';
import { changeLayer, LAYER_IDS } from './mix.ts';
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

test('changing a layer leaves the rest of the mix alone', () => {
  const before = structuredClone(DEFAULT_MIX);
  const after = changeLayer(DEFAULT_MIX, 'wind', { volume: 0.4 });
  expect(after.layers[2]).toEqual({ ...before.layers[2], volume: 0.4 });
  expect(after.layers.filter(({ id }) => id !== 'wind')).toEqual(
    before.layers.filter(({ id }) => id !== 'wind'),
  );
  expect(DEFAULT_MIX).toEqual(before);
});

test('muting keeps the volume, and a new volume keeps the mute', () => {
  const muted = changeLayer(DEFAULT_MIX, 'rain', { muted: true });
  expect(muted.layers[0]).toMatchObject({ volume: 0.6, muted: true });
  expect(changeLayer(muted, 'rain', { volume: 0.3 }).layers[0]).toMatchObject({
    volume: 0.3,
    muted: true,
  });
});
