import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_NAMES, LANGUAGES, saveLanguage, type Language } from '../i18n/language.ts';

export function LanguageMenu() {
  const { t, i18n } = useTranslation();
  const current = i18n.language as Language;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const closeOutside = ({ target }: PointerEvent) => {
      if (!root.current?.contains(target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function choose(language: Language) {
    void i18n.changeLanguage(language);
    saveLanguage(language);
    close();
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    const items = [...(menu.current?.querySelectorAll('button') ?? [])];
    const at = items.findIndex((item) => item === document.activeElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
    if (next === undefined) return;
    event.preventDefault(); // the arrows would scroll
    items.at(next % items.length)?.focus();
  }

  return (
    <div ref={root} className="relative ml-auto">
      <button
        ref={button}
        type="button"
        aria-label={t('language.button', { name: LANGUAGE_NAMES[current] })}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' || open) return;
          event.preventDefault();
          setOpen(true);
        }}
        className="chip focus-ring flex items-center gap-1 border border-edge px-2 sm:gap-2 sm:px-3.5"
      >
        <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18" />
        </svg>
        <span className="w-6 uppercase">{current}</span>
        <svg
          viewBox="0 0 24 24"
          className="size-4 fill-none stroke-current stroke-2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={open ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} />
        </svg>
      </button>
      {open && (
        <div
          ref={menu}
          role="menu"
          tabIndex={-1}
          aria-label={t('language.menu')}
          onKeyDown={handleKey}
          className="absolute top-full right-0 z-20 mt-2 grid w-44 gap-1 rounded-xl border border-edge bg-bar p-1.5 shadow-lg"
        >
          {LANGUAGES.map((language) => (
            <button
              key={language}
              type="button"
              role="menuitemradio"
              aria-checked={language === current}
              tabIndex={-1}
              lang={language}
              onClick={() => choose(language)}
              className={`focus-ring flex min-h-11 items-center gap-3 rounded-lg px-3 text-left hover:bg-hover ${
                language === current ? 'font-bold' : ''
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-5 fill-none stroke-current stroke-2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {language === current && <path d="m5 12.5 5 5L19 7" />}
              </svg>
              {LANGUAGE_NAMES[language]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
