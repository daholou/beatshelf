import { expect, test } from 'vitest';
import { createMix, type MixState } from './mix.ts';
import { DEFAULT_MIX } from './presets.ts';
import { decodeMix, encodeMix } from './urlState.ts';

const MIX: MixState = {
  v: 1,
  masterVolume: 0.65,
  theme: 'ember',
  layers: [
    { id: 'rain', volume: 0.42, pan: -0.75, depth: 0.1, muted: false },
    { id: 'brown', volume: 0, pan: 0, depth: 0.7, muted: false },
    { id: 'wind', volume: 0.2, pan: 1, depth: 1, muted: true },
    { id: 'crackle', volume: 0.7, pan: 0.33, depth: 0.55, muted: false },
    { id: 'drone', volume: 0.08, pan: -1, depth: 0, muted: false },
    // Newer than the link below, so it is added silently.
    { id: 'ocean', volume: 0, pan: 0, depth: 0.7, muted: false },
    { id: 'train', volume: 0, pan: 0, depth: 0.7, muted: false },
    { id: 'palm', volume: 0, pan: 0, depth: 0.7, muted: false },
    { id: 'stream', volume: 0, pan: 0, depth: 0.7, muted: false },
  ],
};

/** A link someone may have saved. Never change it: it must keep opening MIX. */
const SAVED_LINK = [
  '#s=eyJ2IjoxLCJtYXN0ZXJWb2x1bWUiOjAuNjUsInRoZW1lIjoiZW1iZXIiLCJsYXllcnMiOlt7ImlkIjoicmFpbiI',
  'sInZvbHVtZSI6MC40MiwicGFuIjotMC43NSwiZGVwdGgiOjAuMSwibXV0ZWQiOmZhbHNlfSx7ImlkIjoiYnJvd24iL',
  'CJ2b2x1bWUiOjAsInBhbiI6MCwiZGVwdGgiOjAuNywibXV0ZWQiOmZhbHNlfSx7ImlkIjoid2luZCIsInZvbHVtZSI',
  '6MC4yLCJwYW4iOjEsImRlcHRoIjoxLCJtdXRlZCI6dHJ1ZX0seyJpZCI6ImNyYWNrbGUiLCJ2b2x1bWUiOjAuNywic',
  'GFuIjowLjMzLCJkZXB0aCI6MC41NSwibXV0ZWQiOmZhbHNlfSx7ImlkIjoiZHJvbmUiLCJ2b2x1bWUiOjAuMDgsInB',
  'hbiI6LTEsImRlcHRoIjowLCJtdXRlZCI6ZmFsc2V9XX0',
].join('');

/** Summer Night, a preset whose main sound, `crickets`, was removed. Never change it. */
const SUMMER_NIGHT_LINK = [
  '#s=eyJ2IjoxLCJtYXN0ZXJWb2x1bWUiOjAuOCwidGhlbWUiOiJtb3NzIiwibGF5ZXJzIjpbeyJpZCI6InJhaW4iLCJ2b',
  '2x1bWUiOjAsInBhbiI6MCwiZGVwdGgiOjAuNywibXV0ZWQiOmZhbHNlfSx7ImlkIjoiYnJvd24iLCJ2b2x1bWUiOjAuM',
  'ywicGFuIjowLCJkZXB0aCI6MC43LCJtdXRlZCI6ZmFsc2V9LHsiaWQiOiJ3aW5kIiwidm9sdW1lIjowLjMsInBhbiI6M',
  'CwiZGVwdGgiOjAuNywibXV0ZWQiOmZhbHNlfSx7ImlkIjoiY3JhY2tsZSIsInZvbHVtZSI6MCwicGFuIjowLCJkZXB0a',
  'CI6MC43LCJtdXRlZCI6ZmFsc2V9LHsiaWQiOiJkcm9uZSIsInZvbHVtZSI6MCwicGFuIjowLCJkZXB0aCI6MC43LCJtd',
  'XRlZCI6ZmFsc2V9LHsiaWQiOiJvY2VhbiIsInZvbHVtZSI6MCwicGFuIjowLCJkZXB0aCI6MC43LCJtdXRlZCI6ZmFsc',
  '2V9LHsiaWQiOiJjcmlja2V0cyIsInZvbHVtZSI6MC40NSwicGFuIjowLCJkZXB0aCI6MC43LCJtdXRlZCI6ZmFsc2V9L',
  'HsiaWQiOiJ0cmFpbiIsInZvbHVtZSI6MCwicGFuIjowLCJkZXB0aCI6MC43LCJtdXRlZCI6ZmFsc2V9XX0',
].join('');

const encode = (text: string) => `#s=${btoa(text)}`;

test('a link made by an earlier version still opens the same mix', () => {
  expect(decodeMix(SAVED_LINK)).toEqual({ mix: MIX, damaged: false });
});

test('a link with a sound that was removed still plays its other sounds', () => {
  const mix = createMix('moss', { wind: 0.3, brown: 0.3 });
  expect(decodeMix(SUMMER_NIGHT_LINK)).toEqual({ mix, damaged: false });
});

test('a mix survives the round trip', () => {
  for (const mix of [MIX, DEFAULT_MIX]) expect(decodeMix(encodeMix(mix)).mix).toEqual(mix);
});

test('numbers are rounded to 2 decimals, and the link needs no escaping', () => {
  const link = encodeMix({ ...MIX, masterVolume: 0.123456 });
  expect(decodeMix(link).mix.masterVolume).toBe(0.12);
  expect(link).toMatch(/^#s=[\w-]+$/);
});

test('an address without a mix opens the default mix', () => {
  for (const hash of ['', '#', '#other']) {
    expect(decodeMix(hash)).toEqual({ mix: DEFAULT_MIX, damaged: false });
  }
});

test('a damaged link opens the default mix and says so', () => {
  const damaged = [
    '#s=',
    '#s=%%%',
    '#s=héllo',
    SAVED_LINK.slice(0, -40),
    encode('not json'),
    encode('null'),
    encode('{"v":2,"layers":[]}'),
    encode(JSON.stringify({ ...MIX, extra: 'x'.repeat(4096) })),
  ];
  for (const hash of damaged) expect(decodeMix(hash)).toEqual({ mix: DEFAULT_MIX, damaged: true });
});
