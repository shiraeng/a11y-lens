import { describe, expect, it } from 'vitest';
import { FIXES, FIXES_HE, fixFor } from '../src/fixes.js';
import { ISRAEL_RULES, ISRAEL_TEXT_HE } from '../src/israel-checks.js';
import { localizeIssue, resolveLang } from '../src/i18n.js';
import type { Issue } from '../src/types.js';

const HEBREW_LETTER = /[א-ת]/;

describe('resolveLang', () => {
  it('uses ?lang= when it is supported', () => {
    expect(resolveLang('he')).toBe('he');
    expect(resolveLang('he-IL')).toBe('he');
    expect(resolveLang('en')).toBe('en');
  });

  it('lets ?lang= beat the Accept-Language header', () => {
    expect(resolveLang('en', 'he-IL,he;q=0.9')).toBe('en');
  });

  it('falls back to the header when ?lang= is missing or unsupported', () => {
    expect(resolveLang(undefined, 'he-IL,he;q=0.9,en;q=0.8')).toBe('he');
    expect(resolveLang('fr', 'he')).toBe('he');
    expect(resolveLang(['he'], undefined)).toBe('en'); // ?lang=a&lang=b arrives as an array
  });

  it('orders the header by q-value, not by position', () => {
    expect(resolveLang(undefined, 'en;q=0.4, he;q=0.9')).toBe('he');
    expect(resolveLang(undefined, 'he;q=0.2, en;q=0.8')).toBe('en');
  });

  it('understands the legacy "iw" code and ignores wildcards and q=0', () => {
    expect(resolveLang(undefined, 'iw')).toBe('he');
    expect(resolveLang(undefined, '*, he;q=0, en;q=0.5')).toBe('en');
  });

  it('falls back to English when nothing is supported or nothing is sent', () => {
    expect(resolveLang(undefined, 'fr-FR,de;q=0.8')).toBe('en');
    expect(resolveLang(undefined, undefined)).toBe('en');
    expect(resolveLang('', '')).toBe('en');
    expect(resolveLang(undefined, 'garbage;;;q=x')).toBe('en');
  });
});

describe('fixFor', () => {
  it('returns the Hebrew fix when there is one', () => {
    expect(fixFor('image-alt', 'he')).toMatch(HEBREW_LETTER);
  });

  it('keeps code snippets unchanged inside the Hebrew text', () => {
    const fix = fixFor('image-alt', 'he')!;
    expect(fix).toContain('<img src="team.jpg"');
    expect(fix).toContain('alt=""');
  });

  it('returns English for English', () => {
    expect(fixFor('image-alt', 'en')).toBe(FIXES['image-alt']);
  });

  it('falls back to English when a rule has no Hebrew fix', () => {
    const untranslated = Object.keys(FIXES).find((id) => !(id in FIXES_HE))!;
    expect(untranslated).toBeDefined();
    expect(fixFor(untranslated, 'he')).toBe(FIXES[untranslated]);
  });

  it('falls back to the stored fix, then to nothing', () => {
    expect(fixFor('some-new-rule', 'he', 'Stored English fix')).toBe('Stored English fix');
    expect(fixFor('some-new-rule', 'he')).toBeUndefined();
    expect(fixFor('some-new-rule', 'en')).toBeUndefined();
  });
});

describe('Hebrew texts', () => {
  it('every Hebrew fix belongs to a rule we know about', () => {
    for (const id of Object.keys(FIXES_HE)) expect(id in FIXES || id in ISRAEL_RULES, id).toBe(true);
  });

  it('every Israeli rule has a Hebrew fix, title and description', () => {
    for (const id of Object.keys(ISRAEL_RULES)) {
      expect(FIXES_HE[id], `${id} fix`).toMatch(HEBREW_LETTER);
      expect(ISRAEL_TEXT_HE[id]?.title, `${id} title`).toMatch(HEBREW_LETTER);
      expect(ISRAEL_TEXT_HE[id]?.description, `${id} description`).toMatch(HEBREW_LETTER);
    }
  });

  it('every snippet is wrapped in a left-to-right isolate so it cannot scramble', () => {
    for (const [id, text] of Object.entries(FIXES_HE)) {
      const opens = (text.match(/⁦/g) ?? []).length;
      const closes = (text.match(/⁩/g) ?? []).length;
      expect(opens, id).toBe(closes);
    }
  });
});

describe('localizeIssue', () => {
  const issue = (overrides: Partial<Issue>): Issue => ({
    ruleId: 'image-alt',
    source: 'axe',
    impact: 'critical',
    title: 'Images must have alternative text',
    description: 'Ensure <img> elements have alternative text',
    wcag: ['1.1.1'],
    fix: FIXES['image-alt'],
    nodes: [{ target: '.hero > img', html: '<img src="a.svg">', isThirdParty: false }],
    ...overrides,
  });

  it('translates title, description and fix, but never the page content', () => {
    const out = localizeIssue(issue({}), 'he');
    expect(out.fix).toMatch(HEBREW_LETTER);
    expect(out.title).toMatch(HEBREW_LETTER);
    expect(out.description).toMatch(HEBREW_LETTER);
    expect(out.nodes[0].target).toBe('.hero > img');
    expect(out.nodes[0].html).toBe('<img src="a.svg">');
  });

  it('shows the Hebrew failure message when the scan recorded one, and keeps English otherwise', () => {
    const withHe = issue({ nodes: [{ target: 'img', html: '<img>', failureSummary: 'Fix any of the following', failureSummaryHe: 'תקנו את אחד מהבאים', isThirdParty: false }] });
    expect(localizeIssue(withHe, 'he').nodes[0].failureSummary).toBe('תקנו את אחד מהבאים');
    expect(localizeIssue(withHe, 'en').nodes[0].failureSummary).toBe('Fix any of the following');
    const legacy = issue({ nodes: [{ target: 'img', html: '<img>', failureSummary: 'Fix any of the following', isThirdParty: false }] });
    expect(localizeIssue(legacy, 'he').nodes[0].failureSummary).toBe('Fix any of the following');
  });

  it('keeps the English texts of an axe rule that has no Hebrew translation', () => {
    const out = localizeIssue(issue({ ruleId: 'made-up-rule', title: 'Original title', description: 'Original description', fix: undefined }), 'he');
    expect(out.title).toBe('Original title');
    expect(out.description).toBe('Original description');
    expect(out.fix).toBeUndefined();
  });

  it('also translates the title and description of our own Israeli rules', () => {
    const out = localizeIssue(issue({ ruleId: 'il-rtl-direction', source: 'israel', title: 'x', description: 'y', fix: 'z' }), 'he');
    expect(out.title).toBe(ISRAEL_TEXT_HE['il-rtl-direction'].title);
  });

  it('returns the issue untouched for English', () => {
    const original = issue({});
    expect(localizeIssue(original, 'en')).toBe(original);
  });
});
