import { describe, expect, it } from 'vitest';
import { en } from './en';
import { he } from './he';
import { interpolate, pickLanguage, translate, translatePlural, type Dict, type Lang } from './translate';

// Small dictionaries so each behavior is tested in isolation from the real texts.
const dicts: Record<Lang, Dict> = {
  en: { hello: 'Hello {name}', onlyEnglish: 'Only in English', 'file.one': '1 file', 'file.other': '{n} files' },
  he: { hello: 'שלום {name}', 'file.one': 'קובץ אחד', 'file.other': '{n} קבצים' },
};

describe('translate', () => {
  it('returns the text in the chosen language', () => {
    expect(translate('he', 'hello', { name: 'שירה' }, dicts)).toBe('שלום שירה');
    expect(translate('en', 'hello', { name: 'Shira' }, dicts)).toBe('Hello Shira');
  });

  it('falls back to English when the key is missing in the chosen language', () => {
    expect(translate('he', 'onlyEnglish', undefined, dicts)).toBe('Only in English');
  });

  it('returns the key itself when it is missing everywhere, instead of crashing', () => {
    expect(translate('he', 'no.such.key', undefined, dicts)).toBe('no.such.key');
  });

  it('falls back to English for an unknown language code', () => {
    expect(translate('fr' as Lang, 'hello', { name: 'X' }, dicts)).toBe('Hello X');
  });
});

describe('interpolate', () => {
  it('replaces every placeholder, numbers included', () => {
    expect(interpolate('{a} + {a} = {b}', { a: 2, b: 4 })).toBe('2 + 2 = 4');
  });
  it('leaves a placeholder without a value visible', () => {
    expect(interpolate('Hi {name}', {})).toBe('Hi {name}');
  });
  it('does not touch text without variables', () => {
    expect(interpolate('plain {text}')).toBe('plain {text}');
  });
});

describe('translatePlural', () => {
  it('uses .one for exactly one and .other otherwise', () => {
    expect(translatePlural('en', 'file', 1, undefined, dicts)).toBe('1 file');
    expect(translatePlural('en', 'file', 3, undefined, dicts)).toBe('3 files');
    expect(translatePlural('en', 'file', 0, undefined, dicts)).toBe('0 files');
    expect(translatePlural('he', 'file', 2, undefined, dicts)).toBe('2 קבצים');
  });
});

describe('pickLanguage', () => {
  it('prefers the saved choice over the browser language', () => {
    expect(pickLanguage('en', ['he-IL'])).toBe('en');
    expect(pickLanguage('he', ['en-US'])).toBe('he');
  });
  it('ignores a saved value that is not a supported language', () => {
    expect(pickLanguage('klingon', ['he'])).toBe('he');
    expect(pickLanguage('', ['en-GB'])).toBe('en');
  });
  it('detects Hebrew, including the legacy "iw" code', () => {
    expect(pickLanguage(null, ['he-IL', 'en-US'])).toBe('he');
    expect(pickLanguage(null, ['iw'])).toBe('he');
  });
  it('uses the first supported language in the browser’s order', () => {
    expect(pickLanguage(null, ['fr-FR', 'he', 'en'])).toBe('he');
    expect(pickLanguage(null, ['fr-FR', 'en-US', 'he'])).toBe('en');
  });
  it('falls back to English when nothing matches', () => {
    expect(pickLanguage(null, ['fr-FR', 'de'])).toBe('en');
    expect(pickLanguage(undefined, [])).toBe('en');
  });
});

describe('real dictionaries', () => {
  const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  it('Hebrew has exactly the same keys as English', () => {
    expect(Object.keys(he).sort()).toEqual(Object.keys(en).sort());
  });

  it('every Hebrew text keeps the placeholders of the English one', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(he[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('has no empty texts', () => {
    for (const text of [...Object.values(en), ...Object.values(he)]) expect(text.trim()).not.toBe('');
  });

  it('every plural key has both forms', () => {
    const keys = Object.keys(en);
    for (const key of keys.filter((k) => k.endsWith('.one'))) expect(keys).toContain(key.replace(/\.one$/, '.other'));
    for (const key of keys.filter((k) => k.endsWith('.other'))) expect(keys).toContain(key.replace(/\.other$/, '.one'));
  });
});
