import type { Page } from 'playwright';

/**
 * Detection of third-party widgets.
 *
 * Problems inside a map, a chat bubble or a cookie banner usually cannot be
 * fixed by the site owner, so they count less towards the score and can be
 * hidden in the UI. To teach the scanner about a new widget, add one entry to
 * THIRD_PARTY_RULES below; nothing else needs to change.
 */

export interface ThirdPartyRule {
  /** Name shown in the UI: "Third-party: Mapbox GL" */
  name: string;
  /** CSS selectors. An element matches when it, or any of its ancestors, matches one. */
  selectors?: string[];
  /** Text to look for in an <iframe src> (host + path, lowercase). */
  hosts?: string[];
}

export const THIRD_PARTY_RULES: ThirdPartyRule[] = [
  // Maps
  { name: 'Mapbox GL', selectors: ['[class*="mapboxgl-"]', '[class*="mapbox-"]'] },
  { name: 'Google Maps', selectors: ['.gm-style', '.gmnoprint', '.pac-container'], hosts: ['google.com/maps', 'maps.google.', 'maps.googleapis.com'] },
  { name: 'Leaflet', selectors: ['.leaflet-container'] },

  // Bot protection
  {
    name: 'reCAPTCHA',
    selectors: ['.g-recaptcha', '.grecaptcha-badge', '[class*="grecaptcha"]'],
    hosts: ['google.com/recaptcha', 'recaptcha.net'],
  },
  { name: 'hCaptcha', selectors: ['.h-captcha'], hosts: ['hcaptcha.com'] },

  // Video embeds
  { name: 'YouTube', hosts: ['youtube.com', 'youtube-nocookie.com', 'youtu.be'] },
  { name: 'Vimeo', hosts: ['vimeo.com'] },

  // Chat widgets
  { name: 'Intercom', selectors: ['#intercom-container', '.intercom-lightweight-app', '[class*="intercom-"]'], hosts: ['intercom.io'] },
  { name: 'Drift', selectors: ['#drift-widget', '#drift-widget-container'], hosts: ['drift.com'] },
  { name: 'HubSpot chat', selectors: ['#hubspot-messages-iframe-container'], hosts: ['hubspot.com'] },
  { name: 'Zendesk', selectors: ['#launcher', 'iframe[data-product="web_widget"]'], hosts: ['zopim.com', 'zdassets.com'] },
  { name: 'Tawk.to', selectors: ['#tawkchat-container', '[id^="tawk"]'], hosts: ['tawk.to'] },
  { name: 'Crisp', selectors: ['.crisp-client'], hosts: ['crisp.chat'] },
  { name: 'Tidio', selectors: ['#tidio-chat', '#tidio-chat-iframe'], hosts: ['tidio.co'] },
  { name: 'Facebook widgets', selectors: ['#fb-root', '.fb_dialog', '.fb-customerchat'], hosts: ['facebook.com/plugins'] },

  // Cookie banners
  { name: 'OneTrust', selectors: ['#onetrust-consent-sdk', '#onetrust-banner-sdk'] },
  { name: 'Cookiebot', selectors: ['#CybotCookiebotDialog'] },
  { name: 'Osano', selectors: ['.osano-cm-window', '.osano-cm-dialog'] },
  { name: 'Cookie banner', selectors: ['.cc-window', '#cookiescript_injected', '[id*="cookie-banner" i]', '[class*="cookie-banner" i]', '[class*="cookie-consent" i]', '[id*="cookie-consent" i]'] },
];

export interface DetectItem {
  /** CSS selector of the failing element (the last hop when it is inside an iframe). */
  target: string;
  /** Selector of the iframe that contains the element, when it is inside one. */
  frame?: string;
}

/**
 * Runs inside the browser, so it must not use anything from the surrounding
 * module. Returns, for each item, the widget name or null.
 */
function detectInPage(args: { items: DetectItem[]; rules: ThirdPartyRule[] }): (string | null)[] {
  const { items, rules } = args;

  const nameForUrl = (raw: string): string | null => {
    let url: URL;
    try {
      url = new URL(raw, location.href);
    } catch {
      return null;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const haystack = (url.hostname + url.pathname).toLowerCase();
    for (const rule of rules) for (const host of rule.hosts ?? []) if (haystack.includes(host)) return rule.name;
    // Any other cross-origin frame is somebody else's content: name it after its host.
    return url.origin !== location.origin ? url.hostname : null;
  };

  const nameForElement = (el: Element): string | null => {
    for (const rule of rules) {
      for (const selector of rule.selectors ?? []) {
        try {
          if (el.closest(selector)) return rule.name;
        } catch {
          /* a selector the browser rejects must not break the scan */
        }
      }
    }
    if (el instanceof HTMLIFrameElement) {
      const src = el.getAttribute('src');
      if (src) return nameForUrl(src);
    }
    return null;
  };

  return items.map((item) => {
    try {
      const el = document.querySelector(item.frame ?? item.target);
      return el ? nameForElement(el) : null;
    } catch {
      return null;
    }
  });
}

export async function detectThirdParty(page: Page, items: DetectItem[]): Promise<(string | null)[]> {
  if (items.length === 0) return [];
  return page.evaluate(detectInPage, { items, rules: THIRD_PARTY_RULES });
}
