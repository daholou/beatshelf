import { expect, test } from 'vitest';
import { shortcutFor } from './shortcuts.ts';

const press = (key: string, change = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  repeat: false,
  ...change,
});

test('Space plays or pauses, unless a control has focus', () => {
  expect(shortcutFor(press(' '), false)).toBe('togglePlay');
  expect(shortcutFor(press(' '), true)).toBeUndefined();
});

test('M mutes, wherever the focus is', () => {
  expect(shortcutFor(press('m'), false)).toBe('toggleMute');
  expect(shortcutFor(press('M'), true)).toBe('toggleMute');
});

test('browser shortcuts, held keys and other keys do nothing', () => {
  for (const change of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { repeat: true }]) {
    expect(shortcutFor(press('m', change), false)).toBeUndefined();
    expect(shortcutFor(press(' ', change), false)).toBeUndefined();
  }
  expect(shortcutFor(press('Enter'), false)).toBeUndefined();
});
