import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Key } from './en';
import { dirOf, localeOf, pickLanguage, translate, translatePlural, type Lang, type Vars } from './translate';

const STORAGE_KEY = 'a11y-lens.lang';

interface I18n {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  setLang: (lang: Lang) => void;
  t: (key: Key, vars?: Vars) => string;
  /** Plural: uses key.one / key.other */
  tn: (key: string, n: number, vars?: Vars) => string;
  /** "5 min ago", or a date for older times */
  ago: (iso: string) => string;
  date: (iso: string, options?: Intl.DateTimeFormatOptions) => string;
}

const Ctx = createContext<I18n | null>(null);

// Storage can throw (private windows, blocked cookies); the app must work without it.
function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() =>
    pickLanguage(readStored(), navigator.languages?.length ? navigator.languages : [navigator.language]),
  );

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = dirOf(lang);
    document.title = translate(lang, 'app.title');
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* the choice just will not be remembered */
    }
  }, []);

  const value = useMemo<I18n>(() => {
    const locale = localeOf(lang);
    const date = (iso: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
      new Date(iso).toLocaleString(locale, options);
    return {
      lang,
      dir: dirOf(lang),
      setLang,
      t: (key, vars) => translate(lang, key, vars),
      tn: (key, n, vars) => translatePlural(lang, key, n, vars),
      date,
      ago: (iso) => {
        const seconds = (Date.now() - new Date(iso).getTime()) / 1000;
        if (seconds < 60) return translate(lang, 'time.justNow');
        if (seconds < 3600) return translatePlural(lang, 'time.minutes', Math.floor(seconds / 60));
        if (seconds < 86400) return translatePlural(lang, 'time.hours', Math.floor(seconds / 3600));
        return date(iso);
      },
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
