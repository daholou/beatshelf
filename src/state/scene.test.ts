import { expect, test } from 'vitest';
import { changeLayer, createMix } from './mix.ts';
import { PRESETS } from './presets.ts';
import { layerToPlace, sceneFor } from './scene.ts';

test('every preset opens its own scene', () => {
  expect(PRESETS.map(({ name, mix }) => [name, sceneFor(mix.layers)])).toEqual([
    ['Library Rain', 'library'],
    ['Midnight Train', 'train'],
    ['Campfire', 'fire'],
    ['Night Shore', 'shore'],
    ['Palm Breeze', 'palms'],
    ['Forest Brook', 'brook'],
  ]);
});

test('the loudest sound that belongs to a place decides, and muted sounds do not count', () => {
  const mix = createMix('midnight', { rain: 0.4, crackle: 0.5, brown: 1 });
  expect(sceneFor(mix.layers)).toBe('fire');
  expect(sceneFor(changeLayer(mix, 'crackle', { muted: true }).layers)).toBe('library');
});

test('without such a sound, the scene is the open field', () => {
  for (const volumes of [{}, { brown: 0.5, wind: 0.5, drone: 0.5 }]) {
    expect(sceneFor(createMix('midnight', volumes).layers)).toBe('field');
  }
});

test('the sound to place first is the main one, or else one that can be heard', () => {
  const first = (volumes: Parameters<typeof createMix>[1]) =>
    layerToPlace(createMix('midnight', volumes).layers).id;
  expect(first({ brown: 0.6, train: 0.5 })).toBe('train');
  expect(first({ drone: 0.2 })).toBe('drone');
  expect(first({})).toBe('rain');
});
