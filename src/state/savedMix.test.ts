import { expect, test } from 'vitest';
import { changeLayer } from './mix.ts';
import { DEFAULT_MIX } from './presets.ts';
import { chooseMix } from './savedMix.ts';
import { encodeMix } from './urlState.ts';

const MINE = changeLayer(DEFAULT_MIX, 'wind', { volume: 0.3 });
const SHARED = changeLayer(DEFAULT_MIX, 'drone', { volume: 0.9 });

test('a link wins over the saved mix, which wins over the default', () => {
  expect(chooseMix(encodeMix(SHARED), encodeMix(MINE)).mix).toEqual(SHARED);
  expect(chooseMix('', encodeMix(MINE)).mix).toEqual(MINE);
  expect(chooseMix('', null).mix).toEqual(DEFAULT_MIX);
});

test('damaged storage is ignored silently, but a damaged link is reported', () => {
  for (const saved of ['', 'nonsense', '#s=%%%']) {
    expect(chooseMix('', saved)).toEqual({ mix: DEFAULT_MIX, damaged: false });
  }
  expect(chooseMix('#s=%%%', encodeMix(MINE))).toEqual({ mix: DEFAULT_MIX, damaged: true });
});
