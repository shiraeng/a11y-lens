import { en } from './en';
import { he } from './he';

export type Lang = 'en' | 'he';
export const LANGS: readonly Lang[] = ['en', 'he'];
export type Dict = Record<string, string>;
export type Vars = Record<string, string | number>;

export const DICTIONARIES: Record<Lang, Dict> = { en, he };

export const isLang = (value: unknown): value is Lang => typeof value === 'string' && (LANGS as readonly string[]).includes(value);

/** Replaces {name} placeholders. A placeholder with no value is left visible, so a mistake is easy to spot. */
export function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/**
 * Looks a key up in the chosen language. A key that is missing there falls
 * back to English; a key missing everywhere is returned as is, so the gap
 * is visible in the UI instead of crashing.
 */
export function translate(lang: Lang, key: string, vars?: Vars, dicts: Record<Lang, Dict> = DICTIONARIES): string {
  const raw = dicts[lang]?.[key] ?? dicts.en[key] ?? key;
  return interpolate(raw, vars);
}

/** Plural lookup: uses `key.one` when n is 1 and `key.other` otherwise. {n} is always available. */
export function translatePlural(lang: Lang, key: string, n: number, vars?: Vars, dicts: Record<Lang, Dict> = DICTIONARIES): string {
  return translate(lang, `${key}.${n === 1 ? 'one' : 'other'}`, { n, ...vars }, dicts);
}

/**
 * Chooses the starting language: an explicit saved choice wins, otherwise the
 * first browser language we support, otherwise English.
 */
export function pickLanguage(stored: string | null | undefined, browserLanguages: readonly string[]): Lang {
  if (isLang(stored)) return stored;
  for (const tag of browserLanguages) {
    const primary = tag.toLowerCase().split('-')[0];
    if (primary === 'he' || primary === 'iw') return 'he'; // "iw" is the old code for Hebrew
    if (primary === 'en') return 'en';
  }
  return 'en';
}

export const localeOf = (lang: Lang) => (lang === 'he' ? 'he-IL' : 'en-GB');
export const dirOf = (lang: Lang) => (lang === 'he' ? 'rtl' : 'ltr');
