import { expect, test } from 'vitest';
import { quietWav } from './wav.ts';

test('the quiet file has the right size and is never louder than one step', () => {
  const file = quietWav(10);
  const view = new DataView(file);
  expect(file.byteLength).toBe(44 + 10 * 8000 * 2);
  expect(view.getUint32(4, true)).toBe(file.byteLength - 8);
  expect(view.getUint32(40, true)).toBe(file.byteLength - 44);
  expect(new Set(new Int16Array(file, 44))).toEqual(new Set([-1, 1]));
});
