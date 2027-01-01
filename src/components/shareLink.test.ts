import { expect, test, vi } from 'vitest';
import { shareLink } from './shareLink.ts';

const LINK = 'https://example.com/#s=abc';
const works = () => vi.fn(async () => {});
const fails = (name: string) => async () => {
  throw new DOMException('', name);
};

test('the share window comes first, and nothing is copied', async () => {
  const share = works();
  const copy = works();
  expect(await shareLink(LINK, { share, copy })).toBe('shared');
  expect(share).toHaveBeenCalledWith(LINK);
  expect(copy).not.toHaveBeenCalled();
});

test('closing the share window does nothing else', async () => {
  const copy = works();
  expect(await shareLink(LINK, { share: fails('AbortError'), copy })).toBe('cancelled');
  expect(copy).not.toHaveBeenCalled();
});

test('without a share window, or if it is refused, the link is copied', async () => {
  const copy = works();
  expect(await shareLink(LINK, { copy })).toBe('copied');
  expect(await shareLink(LINK, { share: fails('NotAllowedError'), copy })).toBe('copied');
  expect(copy).toHaveBeenCalledTimes(2);
  expect(copy).toHaveBeenCalledWith(LINK);
});

test('if the link cannot be copied either, the user does it', async () => {
  expect(await shareLink(LINK, {})).toBe('manual');
  expect(await shareLink(LINK, { copy: fails('NotAllowedError') })).toBe('manual');
});
