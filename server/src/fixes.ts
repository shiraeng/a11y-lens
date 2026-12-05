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

/** Converts axe tags like "wcag143" into "1.4.3". */
export function wcagFromTags(tags: string[]): string[] {
  const out = new Set<string>();
  for (const tag of tags) {
    const m = /^wcag(\d)(\d)(\d+)$/.exec(tag);
    if (m) out.add(`${m[1]}.${m[2]}.${m[3]}`);
  }
  return [...out];
}
