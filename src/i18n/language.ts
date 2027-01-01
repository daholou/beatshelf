export const LANGUAGES = ['fr', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Each in its own language, so that everyone can find theirs. */
export const LANGUAGE_NAMES: Record<Language, string> = { fr: 'Français', en: 'English' };

// The app's first name. Changing it would lose what people have saved.
const KEY = 'beatshelf.language';

/** The saved language, or else the first of the browser's languages that we have, or English. */
export function chooseLanguage(saved: string | null, preferred: readonly string[]): Language {
  const known = (tag: string) => LANGUAGES.find((language) => language === tag.toLowerCase().split('-')[0]);
  return LANGUAGES.find((language) => language === saved) ?? preferred.map(known).find(Boolean) ?? 'en';
}

export function loadLanguage(): Language {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked. The app then follows the browser each time.
  }
  return chooseLanguage(saved, navigator.languages);
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // Blocked or full: see above.
  }
}
