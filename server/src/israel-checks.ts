import type { Page } from 'playwright';
import type { Impact, Issue, IssueNode } from './types.js';

/**
 * Checks that generic WCAG tools such as axe-core do not cover:
 * Hebrew content, right-to-left layout, and the accessibility statement
 * that Israeli accessibility regulations require websites to publish.
 *
 * Everything runs inside the browser in one evaluate() call, against the
 * real rendered page (computed styles, not just the HTML source).
 */

interface RawFinding {
  ruleId: string;
  nodes: IssueNode[];
}

interface RuleMeta {
  impact: Impact;
  title: string;
  description: string;
  wcag: string[];
  fix: string;
}

export const ISRAEL_RULES: Record<string, RuleMeta> = {
  'il-html-lang-hebrew': {
    impact: 'serious',
    title: 'Hebrew page is not declared as Hebrew',
    description:
      'Most of the text on this page is Hebrew, but the <html lang> attribute says otherwise. Screen readers pick their voice and pronunciation from this attribute, so Hebrew text gets read with English phonetics.',
    wcag: ['3.1.1'],
    fix: 'Set the page language on the root element: <html lang="he" dir="rtl">',
  },
  'il-rtl-direction': {
    impact: 'serious',
    title: 'Hebrew page is laid out left-to-right',
    description:
      'The page content is Hebrew, but the document direction is LTR. Punctuation, numbers and mixed Hebrew/English text are reordered incorrectly, and the reading order no longer matches the visual order.',
    wcag: ['1.3.2'],
    fix: 'Add dir="rtl" to the <html> element (or set direction: rtl on the body) so the browser applies the Unicode bidirectional algorithm correctly.',
  },
  'il-hebrew-ltr-blocks': {
    impact: 'moderate',
    title: 'Hebrew text blocks rendered left-to-right',
    description:
      'These elements contain Hebrew text but are rendered with direction: ltr, usually because of an inherited style or a hard-coded dir="ltr". Sentence-ending punctuation jumps to the wrong side and mixed-language text becomes hard to read.',
    wcag: ['1.3.2'],
    fix: 'Remove the dir="ltr" / direction: ltr override from these elements, or set dir="rtl" (or dir="auto" for user-generated content).',
  },
  'il-accessibility-statement': {
    impact: 'serious',
    title: 'No link to an accessibility statement',
    description:
      'Israeli accessibility regulations require websites to publish an accessibility statement (הצהרת נגישות) describing the site’s accessibility level and how to contact the accessibility coordinator. No link to one was found on this page.',
    wcag: [],
    fix: 'Add a link labelled "הצהרת נגישות" to the site footer, pointing to a page that describes the accessibility level, known limitations, and contact details for accessibility requests.',
  },
  'il-justified-hebrew': {
    impact: 'minor',
    title: 'Justified Hebrew text',
    description:
      'Justified alignment creates uneven gaps between words ("rivers of white"), which makes text harder to read for people with dyslexia or low vision. Hebrew has no hyphenation to soften this.',
    wcag: ['1.4.8'],
    fix: 'Use text-align: start (right-aligned for RTL) instead of text-align: justify.',
  },
};

/** Hebrew title and description for each rule above (the fix texts live in fixes.ts). */
export const ISRAEL_TEXT_HE: Record<string, { title: string; description: string }> = {
  'il-html-lang-hebrew': {
    title: 'דף בעברית שלא הוגדר כעברית',
    description:
      'רוב הטקסט בדף הוא בעברית, אבל המאפיין lang של אלמנט html מציין שפה אחרת. קוראי מסך בוחרים קול והגייה לפי המאפיין הזה, ולכן טקסט עברי מוקרא עם הגייה אנגלית.',
  },
  'il-rtl-direction': {
    title: 'דף בעברית עם כיווניות משמאל לימין',
    description:
      'תוכן הדף בעברית, אבל כיוון המסמך הוא LTR. סימני פיסוק, מספרים וטקסט מעורב עברית-אנגלית מסודרים בסדר שגוי, וסדר הקריאה אינו תואם את הסדר החזותי.',
  },
  'il-hebrew-ltr-blocks': {
    title: 'בלוקים של טקסט עברי מוצגים משמאל לימין',
    description:
      'באלמנטים האלה יש טקסט בעברית אבל הם מוצגים עם direction: ltr, בדרך כלל בגלל סגנון שעבר בירושה או dir="ltr" שנכתב ידנית. סימני פיסוק בסוף משפט קופצים לצד הלא נכון, וטקסט מעורב קשה לקריאה.',
  },
  'il-accessibility-statement': {
    title: 'אין קישור להצהרת נגישות',
    description:
      'תקנות הנגישות בישראל מחייבות אתרים לפרסם הצהרת נגישות שמתארת את רמת הנגישות של האתר ואת דרכי הפנייה לרכז הנגישות. בדף הזה לא נמצא קישור להצהרה כזו.',
  },
  'il-justified-hebrew': {
    title: 'טקסט עברי מיושר לשני הצדדים',
    description:
      'יישור לשני הצדדים יוצר רווחים לא אחידים בין מילים (״נהרות לבנים״), שמקשים על הקריאה של אנשים עם דיסלקציה או ראייה לקויה. בעברית אין נוהג של חלוקת מילים בסוף שורה שירכך את האפקט.',
  },
};

/** Runs in the browser. Must be self-contained: no closures over Node variables. */
function collectFindings(): RawFinding[] {
  const HEBREW = /[֐-׿]/g;
  const LATIN = /[A-Za-z]/g;
  const MAX_NODES = 15;

  const hebrewRatio = (text: string) => {
    const he = (text.match(HEBREW) || []).length;
    const la = (text.match(LATIN) || []).length;
    return he + la === 0 ? 0 : he / (he + la);
  };

  const selectorFor = (el: Element): string => {
    if (el.id) return `#${CSS.escape(el.id)}`;
    const parts: string[] = [];
    let cur: Element | null = el;
    while (cur && cur.nodeType === 1 && parts.length < 5) {
      let part = cur.tagName.toLowerCase();
      if (cur.id) {
        parts.unshift(`#${CSS.escape(cur.id)}`);
        break;
      }
      const parent: Element | null = cur.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((c) => c.tagName === cur!.tagName);
        if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(cur) + 1})`;
      }
      parts.unshift(part);
      cur = parent;
    }
    return parts.join(' > ');
  };

  const boxOf = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return undefined;
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
  };

  const nodeFor = (el: Element, failureSummary: string, failureSummaryHe: string) => ({
    target: selectorFor(el),
    html: el.outerHTML.replace(/\s+/g, ' ').slice(0, 300),
    failureSummary,
    failureSummaryHe,
    box: boxOf(el),
    isThirdParty: false,
  });

  const findings: RawFinding[] = [];
  const bodyText = document.body?.innerText ?? '';
  const pageIsHebrew = bodyText.length > 20 && hebrewRatio(bodyText) > 0.5;

  // Accessibility statement: required on every Israeli site, so check every page.
  const links = Array.from(document.querySelectorAll('a[href]'));
  const hasStatement = links.some((a) => {
    const label = `${a.textContent ?? ''} ${a.getAttribute('aria-label') ?? ''} ${a.getAttribute('title') ?? ''}`;
    const href = a.getAttribute('href') ?? '';
    return /הצהרת\s*נגישות|נגישות|accessibility/i.test(label) || /accessib|negish/i.test(href);
  });
  if (!hasStatement && pageIsHebrew) {
    findings.push({
      ruleId: 'il-accessibility-statement',
      nodes: [{ target: 'body', html: '<body>…</body>', failureSummary: 'No link mentioning "הצהרת נגישות" or "accessibility" was found.', failureSummaryHe: 'לא נמצא קישור שמזכיר "הצהרת נגישות" או "accessibility".', isThirdParty: false }],
    });
  }

  if (!pageIsHebrew) return findings;

  const html = document.documentElement;
  const lang = (html.getAttribute('lang') ?? '').trim().toLowerCase();
  if (lang && !lang.startsWith('he') && !lang.startsWith('iw')) {
    findings.push({
      ruleId: 'il-html-lang-hebrew',
      nodes: [nodeFor(
          html,
          `lang="${lang}" but ${Math.round(hebrewRatio(bodyText) * 100)}% of the letters on the page are Hebrew.`,
          `lang="${lang}", אבל ${Math.round(hebrewRatio(bodyText) * 100)}% מהאותיות בדף הן בעברית.`,
        )],
    });
  }

  const bodyDir = getComputedStyle(document.body).direction;
  if (bodyDir !== 'rtl') {
    findings.push({
      ruleId: 'il-rtl-direction',
      nodes: [{ ...nodeFor(html, 'The document direction is ltr.', 'כיוון המסמך הוא ltr.'), box: undefined }],
    });
  } else {
    // Only look for individual LTR islands when the page itself is RTL;
    // otherwise every block would be reported for the same root cause.
    const ltrBlocks: IssueNode[] = [];
    const candidates = document.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, td, th, label, blockquote, figcaption, dd, dt');
    for (const el of Array.from(candidates)) {
      const text = (el as HTMLElement).innerText?.trim() ?? '';
      if (text.length < 8 || hebrewRatio(text) < 0.6) continue;
      if (getComputedStyle(el).direction === 'ltr') {
        ltrBlocks.push(nodeFor(el, 'Hebrew text with computed direction: ltr.', 'טקסט בעברית עם כיוון ltr.'));
        if (ltrBlocks.length >= MAX_NODES) break;
      }
    }
    if (ltrBlocks.length) findings.push({ ruleId: 'il-hebrew-ltr-blocks', nodes: ltrBlocks });
  }

  const justified: IssueNode[] = [];
  for (const el of Array.from(document.querySelectorAll('p, li, div, td, blockquote'))) {
    const own = Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent ?? '')
      .join(' ')
      .trim();
    if (own.length < 80 || hebrewRatio(own) < 0.6) continue;
    if (getComputedStyle(el).textAlign === 'justify') {
      justified.push(nodeFor(el, 'Hebrew paragraph with text-align: justify.', 'פסקה בעברית עם text-align: justify.'));
      if (justified.length >= MAX_NODES) break;
    }
  }
  if (justified.length) findings.push({ ruleId: 'il-justified-hebrew', nodes: justified });

  return findings;
}

export async function runIsraelChecks(page: Page): Promise<Issue[]> {
  const raw = await page.evaluate(collectFindings);
  return raw.map((f) => {
    const meta = ISRAEL_RULES[f.ruleId];
    return {
      ruleId: f.ruleId,
      source: 'israel' as const,
      impact: meta.impact,
      title: meta.title,
      description: meta.description,
      wcag: meta.wcag,
      fix: meta.fix,
      nodes: f.nodes,
    };
  });
}
