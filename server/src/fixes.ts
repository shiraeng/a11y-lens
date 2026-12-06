import type { Lang } from './types.js';

/**
 * Hand-written, copy-paste-ready fixes for the axe-core rules that show up
 * most often on real websites. axe-core explains *what* failed; these say
 * *what to change*.
 */
export const FIXES: Record<string, string> = {
  'image-alt':
    'Describe what the image shows: <img src="team.jpg" alt="Our support team at the office">. For purely decorative images use an empty alt: alt="".',
  'input-image-alt': 'Give image buttons a text alternative that names the action: <input type="image" src="go.png" alt="Search">.',
  'color-contrast':
    'Raise the contrast between text and background to at least 4.5:1 (3:1 for text 24px+ or 18.66px+ bold). Darken the text or lighten the background.',
  label:
    'Connect every form field to a visible label: <label for="email">Email</label><input id="email" type="email">. A placeholder is not a label.',
  'select-name': 'Give the <select> a label: <label for="city">City</label><select id="city">…</select>.',
  'link-name':
    'Links need text that says where they go. For icon-only links add an accessible name: <a href="/cart" aria-label="Shopping cart"><svg aria-hidden="true">…</svg></a>.',
  'button-name':
    'Buttons need an accessible name. For icon buttons: <button aria-label="Close dialog"><svg aria-hidden="true">…</svg></button>.',
  'html-has-lang': 'Declare the page language on the root element: <html lang="he"> (or lang="en").',
  'html-lang-valid': 'Use a valid BCP 47 language code, e.g. lang="he", lang="en", lang="ar".',
  'document-title': 'Add a unique, descriptive <title> to the page <head>, e.g. <title>Contact us | Acme</title>.',
  'heading-order': 'Do not skip heading levels: an <h2> should be followed by an <h3>, not an <h4>. Pick heading levels by structure, and style them with CSS.',
  'page-has-heading-one': 'Add one <h1> that describes the main content of the page.',
  'empty-heading': 'Remove empty heading elements, or put the heading text inside them.',
  'landmark-one-main': 'Wrap the main content in a <main> element so screen-reader users can jump straight to it.',
  region: 'Place all content inside landmarks: <header>, <nav>, <main>, <footer>.',
  list: 'Only <li>, <script> or <template> elements may be direct children of <ul> and <ol>.',
  listitem: '<li> elements must be inside a <ul> or <ol>.',
  'frame-title': 'Give every <iframe> a title that describes its content: <iframe title="Store location map" …>.',
  'duplicate-id': 'Element ids must be unique on the page. Rename the duplicates.',
  'duplicate-id-aria': 'ids referenced by aria-labelledby / aria-describedby / label[for] must be unique, or the wrong element is announced.',
  'meta-viewport': 'Do not disable zoom. Remove user-scalable=no and maximum-scale=1 from the viewport <meta> tag.',
  tabindex: 'Avoid tabindex values above 0; they break the natural keyboard order. Use tabindex="0" or restructure the DOM instead.',
  'aria-allowed-attr': 'Remove ARIA attributes that are not allowed on this element’s role.',
  'aria-required-attr': 'Add the ARIA attributes this role requires (for example aria-checked on role="checkbox").',
  'aria-valid-attr-value': 'Fix the ARIA attribute value; ids must exist and enumerated values must be spelled correctly.',
  'aria-hidden-focus': 'Elements inside aria-hidden="true" must not be focusable. Add tabindex="-1" or remove aria-hidden.',
  'link-in-text-block': 'Links inside text must be distinguishable without color, for example with an underline.',
  'nested-interactive': 'Do not nest interactive controls (a button inside a link, or the reverse).',
  'scrollable-region-focusable': 'Make scrollable regions reachable by keyboard: add tabindex="0" and an accessible name.',
  'svg-img-alt': 'Give meaningful SVGs role="img" and a <title>, or aria-label. Hide decorative ones with aria-hidden="true".',
  'video-caption': 'Provide captions for videos with audio: <track kind="captions" srclang="he" src="captions.vtt">.',
  'autocomplete-valid': 'Use a valid autocomplete token, e.g. autocomplete="email", "tel", "given-name".',
  bypass: 'Add a "Skip to main content" link as the first focusable element on the page.',
};

/**
 * Hebrew versions of the fixes for the most common rules, plus our own
 * Hebrew/RTL/Israel rules. Code snippets stay in English and are wrapped in
 * left-to-right isolates (see ltr) so they do not scramble inside Hebrew text.
 * A rule with no entry here falls back to the English fix.
 */
const ltr = (code: string) => `\u2066${code}\u2069`;

export const FIXES_HE: Record<string, string> = {
  'image-alt': `תארו מה מוצג בתמונה: ${ltr('<img src="team.jpg" alt="הצוות שלנו במשרד">')}. לתמונות קישוט בלבד השתמשו ב-alt ריק: ${ltr('alt=""')}.`,
  'input-image-alt': `תנו לכפתורי תמונה טקסט חלופי שמתאר את הפעולה: ${ltr('<input type="image" src="go.png" alt="חיפוש">')}.`,
  'color-contrast':
    'הגדילו את הניגודיות בין הטקסט לרקע לפחות ל-4.5:1 (3:1 לטקסט בגודל 24px ומעלה, או 18.66px ומעלה בהדגשה). הכהו את הטקסט או הבהירו את הרקע.',
  label: `קשרו כל שדה בטופס לתווית גלויה: ${ltr('<label for="email">אימייל</label><input id="email" type="email">')}. טקסט placeholder אינו תחליף לתווית.`,
  'select-name': `תנו לרשימה הנפתחת תווית: ${ltr('<label for="city">עיר</label><select id="city">…</select>')}.`,
  'link-name': `קישורים צריכים טקסט שמסביר לאן הם מובילים. בקישור שמכיל רק אייקון הוסיפו שם נגיש: ${ltr('<a href="/cart" aria-label="עגלת קניות"><svg aria-hidden="true">…</svg></a>')}.`,
  'button-name': `כפתורים צריכים שם נגיש. בכפתור אייקון: ${ltr('<button aria-label="סגירת החלון"><svg aria-hidden="true">…</svg></button>')}.`,
  'html-has-lang': `הגדירו את שפת הדף באלמנט הראשי: ${ltr('<html lang="he">')} (או ${ltr('lang="en"')}).`,
  'html-lang-valid': `השתמשו בקוד שפה תקין לפי BCP 47, למשל ${ltr('lang="he"')}, ${ltr('lang="en"')}, ${ltr('lang="ar"')}.`,
  'document-title': `הוסיפו ל-${ltr('<head>')} כותרת ${ltr('<title>')} ייחודית ותיאורית, למשל ${ltr('<title>צור קשר | החברה שלי</title>')}.`,
  'heading-order': `אל תדלגו על רמות כותרת: אחרי ${ltr('<h2>')} צריכה לבוא ${ltr('<h3>')} ולא ${ltr('<h4>')}. בחרו את רמת הכותרת לפי המבנה, ועצבו אותה ב-CSS.`,
  'page-has-heading-one': `הוסיפו כותרת ${ltr('<h1>')} אחת שמתארת את התוכן המרכזי של הדף.`,
  'empty-heading': 'הסירו כותרות ריקות, או הכניסו בהן את טקסט הכותרת.',
  'landmark-one-main': `עטפו את התוכן המרכזי באלמנט ${ltr('<main>')} כדי שמשתמשי קורא מסך יוכלו לקפוץ אליו ישירות.`,
  region: `מקמו את כל התוכן בתוך אזורי ציון דרך: ${ltr('<header>')}, ${ltr('<nav>')}, ${ltr('<main>')}, ${ltr('<footer>')}.`,
  'frame-title': `תנו לכל ${ltr('<iframe>')} כותרת שמתארת את תוכנו: ${ltr('<iframe title="מפת מיקום החנות" …>')}.`,
  'duplicate-id': 'מזהי id חייבים להיות ייחודיים בדף. שנו את שמות הכפולים.',
  'meta-viewport': `אל תחסמו זום. הסירו את ${ltr('user-scalable=no')} ואת ${ltr('maximum-scale=1')} מתג ה-${ltr('<meta>')} של ה-viewport.`,
  tabindex: `הימנעו מערכי ${ltr('tabindex')} גדולים מ-0, כי הם שוברים את סדר המעבר במקלדת. השתמשו ב-${ltr('tabindex="0"')} או סדרו מחדש את ה-DOM.`,
  'video-caption': `הוסיפו כתוביות לסרטונים עם שמע: ${ltr('<track kind="captions" srclang="he" src="captions.vtt">')}.`,
  bypass: 'הוסיפו קישור ״דלג לתוכן הראשי״ כאלמנט הראשון שאפשר להגיע אליו במקלדת בדף.',
  'link-in-text-block': 'קישורים בתוך טקסט חייבים להיבדל גם בלי צבע, למשל בקו תחתון.',
  'nested-interactive': 'אל תשתילו פקדים אינטראקטיביים זה בתוך זה (כפתור בתוך קישור, או להפך).',
  'scrollable-region-focusable': `אפשרו להגיע לאזורים הניתנים לגלילה במקלדת: הוסיפו ${ltr('tabindex="0"')} ושם נגיש.`,
  'svg-img-alt': `ל-SVG בעל משמעות הוסיפו ${ltr('role="img"')} ו-${ltr('<title>')}, או ${ltr('aria-label')}. את אלה שמשמשים לקישוט הסתירו עם ${ltr('aria-hidden="true"')}.`,
  'aria-hidden-focus': `אלמנטים בתוך ${ltr('aria-hidden="true"')} לא יכולים לקבל פוקוס. הוסיפו ${ltr('tabindex="-1"')} או הסירו את aria-hidden.`,
  'autocomplete-valid': `השתמשו בערך autocomplete תקין, למשל ${ltr('autocomplete="email"')}, ${ltr('"tel"')}, ${ltr('"given-name"')}.`,

  'il-html-lang-hebrew': `הגדירו את שפת הדף באלמנט הראשי: ${ltr('<html lang="he" dir="rtl">')}`,
  'il-rtl-direction': `הוסיפו ${ltr('dir="rtl"')} לאלמנט ${ltr('<html>')} (או ${ltr('direction: rtl')} ל-body) כדי שהדפדפן יפעיל נכון את אלגוריתם הכיווניות של יוניקוד.`,
  'il-hebrew-ltr-blocks': `הסירו את ${ltr('dir="ltr"')} / ${ltr('direction: ltr')} מהאלמנטים האלה, או הגדירו ${ltr('dir="rtl"')} (או ${ltr('dir="auto"')} לתוכן שמשתמשים מזינים).`,
  'il-accessibility-statement':
    'הוסיפו לפוטר האתר קישור בשם ״הצהרת נגישות״ לעמוד שמתאר את רמת הנגישות, מגבלות ידועות ופרטי קשר לבקשות נגישות.',
  'il-justified-hebrew': `השתמשו ב-${ltr('text-align: start')} (יישור לימין בעברית) במקום ${ltr('text-align: justify')}.`,
};

/**
 * The fix text for a rule in the requested language. Falls back to the
 * English fix (the stored one, or the built-in one), and returns undefined
 * when there is no fix at all.
 */
export function fixFor(ruleId: string, lang: Lang, stored?: string): string | undefined {
  const english = stored ?? FIXES[ruleId];
  return lang === 'he' ? FIXES_HE[ruleId] ?? english : english;
}

/** Converts axe tags like "wcag143" into "1.4.3". */
export function wcagFromTags(tags: string[]): string[] {
  const out = new Set<string>();
  for (const tag of tags) {
    const m = /^wcag(\d)(\d)(\d+)$/.exec(tag);
    if (m) out.add(`${m[1]}.${m[2]}.${m[3]}`);
  }
  return [...out];
}
