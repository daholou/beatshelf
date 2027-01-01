import { expect, test } from 'vitest';
import { en } from './en.ts';
import { fr } from './fr.ts';
import { createI18n } from './i18n.ts';
import { chooseLanguage } from './language.ts';

/** Every text with its key, as "shelf.title". */
function flatten(texts: object, prefix = ''): [string, string][] {
  return Object.entries(texts).flatMap(([key, value]: [string, string | object]) =>
    typeof value === 'string' ? [[prefix + key, value] as [string, string]] : flatten(value, `${prefix}${key}.`),
  );
}

const variables = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map(([, name]) => name).sort();

test('both languages have the same texts, with the same variables, and none is empty', () => {
  const english = flatten(en);
  const french = new Map(flatten(fr));
  expect([...french.keys()]).toEqual(english.map(([key]) => key));
  for (const [key, text] of english) {
    expect(french.get(key)?.trim(), key).toBeTruthy();
    expect(variables(french.get(key) ?? ''), key).toEqual(variables(text));
  }
});

test('the language can change at any time', async () => {
  const i18n = createI18n('fr');
  expect(i18n.t('shelf.place', { name: i18n.t('layers.wind') })).toBe('Placer\u00a0: Vent nocturne');
  await i18n.changeLanguage('en');
  expect(i18n.t('shelf.place', { name: i18n.t('layers.wind') })).toBe('Place Night Wind');
});

test('a saved language wins, and a damaged one is ignored', () => {
  expect(chooseLanguage('en', ['fr-FR'])).toBe('en');
  expect(chooseLanguage('fr', ['en'])).toBe('fr');
  for (const saved of ['', 'de', '{"x":1}', 'FR']) expect(chooseLanguage(saved, ['fr'])).toBe('fr');
});

test('the first visit follows the browser, in its order of preference', () => {
  expect(chooseLanguage(null, ['fr-CA', 'en'])).toBe('fr');
  expect(chooseLanguage(null, ['de', 'EN-gb', 'fr'])).toBe('en');
  expect(chooseLanguage(null, ['de-DE', 'fr'])).toBe('fr');
  expect(chooseLanguage(null, ['de', 'fry'])).toBe('en');
  expect(chooseLanguage(null, [])).toBe('en');
});
