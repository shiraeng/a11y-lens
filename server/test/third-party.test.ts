import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { detectThirdParty, THIRD_PARTY_RULES } from '../src/third-party.js';
import { closeBrowser, newScanContext } from '../src/scanner.js';

let context: BrowserContext;
let page: Page;

beforeAll(async () => {
  context = await newScanContext();
  page = await context.newPage();
  // Network is not needed: the iframes below are only inspected, never loaded.
  await page.route('**/*', (route) => (route.request().resourceType() === 'document' && route.request().frame() !== page.mainFrame() ? route.abort() : route.continue()));
  await page.setContent(
    `<body>
      <button id="own">Own button</button>
      <div class="mapboxgl-ctrl-group"><button id="map-zoom"></button></div>
      <div id="onetrust-consent-sdk"><div><a id="cookie-link" href="#">Settings</a></div></div>
      <div class="g-recaptcha"><textarea id="captcha"></textarea></div>
      <iframe id="yt" src="https://www.youtube.com/embed/abc"></iframe>
      <iframe id="vimeo" src="https://player.vimeo.com/video/1"></iframe>
      <iframe id="ad" src="https://widgets.example-ads.net/slot"></iframe>
      <iframe id="local" srcdoc="<p>hello</p>"></iframe>
    </body>`,
    { waitUntil: 'domcontentloaded' },
  );
});
afterAll(async () => {
  await context.close();
  await closeBrowser();
});

const detect = (targets: string[]) => detectThirdParty(page, targets.map((target) => ({ target })));

describe('third-party detection', () => {
  it('leaves the site’s own elements alone', async () => {
    expect(await detect(['#own'])).toEqual([null]);
  });

  it('finds Mapbox by class, including on a descendant of the widget', async () => {
    expect(await detect(['#map-zoom', '.mapboxgl-ctrl-group'])).toEqual(['Mapbox GL', 'Mapbox GL']);
  });

  it('finds a cookie banner by an ancestor id', async () => {
    expect(await detect(['#cookie-link'])).toEqual(['OneTrust']);
  });

  it('finds reCAPTCHA', async () => {
    expect(await detect(['#captcha'])).toEqual(['reCAPTCHA']);
  });

  it('recognizes YouTube and Vimeo embeds by their iframe address', async () => {
    expect(await detect(['#yt', '#vimeo'])).toEqual(['YouTube', 'Vimeo']);
  });

  it('names any other cross-origin iframe after its host', async () => {
    expect(await detect(['#ad'])).toEqual(['widgets.example-ads.net']);
  });

  it('does not treat a same-origin iframe as third-party', async () => {
    expect(await detect(['#local'])).toEqual([null]);
  });

  it('classifies an element inside an iframe by the iframe that contains it', async () => {
    const result = await detectThirdParty(page, [
      { target: 'button.play', frame: '#yt' },
      { target: 'p', frame: '#local' },
    ]);
    expect(result).toEqual(['YouTube', null]);
  });

  it('ignores selectors that do not exist or are not valid', async () => {
    expect(await detect(['#missing', '>>>'])).toEqual([null, null]);
  });

  it('returns nothing for an empty list', async () => {
    expect(await detect([])).toEqual([]);
  });
});

describe('rule list', () => {
  it('has unique names and every rule can match something', () => {
    const names = THIRD_PARTY_RULES.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
    for (const rule of THIRD_PARTY_RULES) expect((rule.selectors?.length ?? 0) + (rule.hosts?.length ?? 0)).toBeGreaterThan(0);
  });

  it('only contains CSS selectors the browser accepts', async () => {
    const bad = await page.evaluate((rules) => {
      const out: string[] = [];
      for (const r of rules) for (const s of r.selectors ?? []) {
        try { document.querySelector(s); } catch { out.push(s); }
      }
      return out;
    }, THIRD_PARTY_RULES);
    expect(bad).toEqual([]);
  });
});
