import { createRequire } from 'node:module';
import { ISRAEL_TEXT_HE } from './israel-checks.js';
import { fixFor } from './fixes.js';
import type { Issue, Lang, ScanDetail } from './types.js';

// axe-core ships community translations of its rule titles and descriptions.
const AXE_HE = createRequire(import.meta.url)('axe-core/locales/he.json') as {
  rules: Record<string, { help?: string; description?: string }>;
};

export const SUPPORTED_LANGS: readonly Lang[] = ['en', 'he'];

/** "he", "he-IL" and the legacy "iw" all mean Hebrew. */
function toLang(tag: string): Lang | undefined {
  const primary = tag.trim().toLowerCase().split('-')[0];
  if (primary === 'he' || primary === 'iw') return 'he';
  if (primary === 'en') return 'en';
  return undefined;
}

/**
 * Picks the response language. An explicit ?lang= wins; otherwise the best
 * supported entry of the Accept-Language header (by q-value, then order);
 * otherwise English.
 */
export function resolveLang(queryLang: unknown, acceptLanguage?: string): Lang {
  if (typeof queryLang === 'string') {
    const fromQuery = toLang(queryLang);
    if (fromQuery) return fromQuery;
  }
  if (acceptLanguage) {
    const ranked = acceptLanguage
      .split(',')
      .map((part, index) => {
        const [tag, ...params] = part.trim().split(';');
        const q = params.map((p) => /^\s*q\s*=\s*([\d.]+)\s*$/.exec(p)?.[1]).find(Boolean);
        return { tag, q: q === undefined ? 1 : Number(q), index };
      })
      .filter((entry) => entry.tag && entry.tag !== '*' && entry.q > 0 && !Number.isNaN(entry.q))
      .sort((a, b) => b.q - a.q || a.index - b.index);
    for (const { tag } of ranked) {
      const lang = toLang(tag);
      if (lang) return lang;
    }
  }
  return 'en';
}

/**
 * Translates the texts around a problem: its title, description and fix.
 * Anything that comes from the scanned page (selectors, HTML) is left exactly as it is.
 */
export function localizeIssue(issue: Issue, lang: Lang): Issue {
  if (lang === 'en') return issue;
  const he = issue.source === 'israel' ? ISRAEL_TEXT_HE[issue.ruleId] : AXE_HE.rules[issue.ruleId];
  const title = he && ('title' in he ? he.title : he.help);
  return {
    ...issue,
    title: title ?? issue.title,
    description: he?.description ?? issue.description,
    fix: fixFor(issue.ruleId, lang, issue.fix),
    // axe's own failure messages come in Hebrew too, when the scan recorded them.
    nodes: issue.nodes.map((n) => (n.failureSummaryHe ? { ...n, failureSummary: n.failureSummaryHe } : n)),
  };
}

export function localizeScan(scan: ScanDetail, lang: Lang): ScanDetail {
  if (lang === 'en') return scan;
  return { ...scan, pages: scan.pages.map((page) => ({ ...page, issues: page.issues.map((issue) => localizeIssue(issue, lang)) })) };
}
