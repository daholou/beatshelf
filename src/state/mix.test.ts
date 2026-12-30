import { expect, test } from 'vitest';
import { LAYERS } from '../audio/layers/index.ts';
import { changeLayer, isSilent, LAYER_IDS, sanitizeMix } from './mix.ts';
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
  expect(DEFAULT_MIX).toMatchObject({ v: 1, masterVolume: 0.8, theme: 'midnight' });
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

test('a layer is silent at volume 0 or when muted, but not when only quiet or far', () => {
  const [rain] = DEFAULT_MIX.layers;
  expect(isSilent(rain)).toBe(false);
  expect(isSilent({ ...rain, volume: 0.01, depth: 0 })).toBe(false);
  expect(isSilent({ ...rain, volume: 0 })).toBe(true);
  expect(isSilent({ ...rain, muted: true })).toBe(true);
});

const layer = (id: string, change = {}) => ({ id, volume: 0.5, pan: 0.2, depth: 0.3, muted: true, ...change });
const sanitizeLayers = (...layers: unknown[]) => sanitizeMix({ v: 1, layers }, 'moss')?.layers;

test('sanitizing keeps a valid mix as it is', () => {
  expect(sanitizeMix(structuredClone(DEFAULT_MIX), 'ember')).toEqual(DEFAULT_MIX);
});

test('sanitizing rejects what is not a mix, or has an unknown version', () => {
  for (const data of [null, 1, 'mix', [], {}, { v: 2, layers: [] }, { v: '1', layers: [] }, { v: 1 }]) {
    expect(sanitizeMix(data, 'moss')).toBeUndefined();
  }
});

test('sanitizing clamps numbers, and replaces those that are not finite numbers', () => {
  expect(sanitizeLayers(layer('rain', { volume: 7, pan: -3, depth: -1 }))?.[0]).toMatchObject({
    volume: 1,
    pan: -1,
    depth: 0,
  });
  expect(
    sanitizeLayers(layer('rain', { volume: '1', pan: null, depth: Infinity, muted: 'yes' }))?.[0],
  ).toEqual({ id: 'rain', volume: 0, pan: 0, depth: 0.7, muted: false });
  expect(sanitizeMix({ v: 1, masterVolume: 5, layers: [] }, 'moss')?.masterVolume).toBe(1);
  expect(sanitizeMix({ v: 1, layers: [] }, 'moss')?.masterVolume).toBe(0.8);
});

test('sanitizing ignores unknown layers and duplicates, and adds missing layers silently', () => {
  const layers = sanitizeLayers(null, layer('unknown'), layer('wind'), layer('wind', { volume: 1 }));
  expect(layers?.map(({ id, volume }) => [id, volume])).toEqual([
    ['rain', 0],
    ['brown', 0],
    ['wind', 0.5],
    ['crackle', 0],
    ['drone', 0],
    ['ocean', 0],
    ['crickets', 0],
    ['train', 0],
  ]);
});

test('sanitizing replaces an unknown theme', () => {
  expect(sanitizeMix({ v: 1, theme: 'neon', layers: [] }, 'moss')?.theme).toBe('moss');
  expect(sanitizeMix({ v: 1, theme: 'ember', layers: [] }, 'moss')?.theme).toBe('ember');
});
