import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { runIsraelChecks } from '../src/israel-checks.js';
import { closeBrowser, newScanContext } from '../src/scanner.js';

const HEBREW = 'המאפייה שלנו אופה לחם טרי בכל בוקר עם קמח מקומי ותסיסה איטית של עשרים וארבע שעות';

let context: BrowserContext;
let page: Page;

beforeAll(async () => {
  context = await newScanContext();
  page = await context.newPage();
});
afterAll(async () => {
  await context.close();
  await closeBrowser();
});

const rulesFor = async (html: string) => {
  await page.setContent(html);
  return (await runIsraelChecks(page)).map((i) => i.ruleId).sort();
};

describe('Hebrew / RTL / Israeli checks', () => {
  it('passes a correct Hebrew page', async () => {
    expect(await rulesFor(`<html lang="he" dir="rtl"><body><p>${HEBREW}</p><a href="/accessibility">הצהרת נגישות</a></body></html>`)).toEqual([]);
  });

  it('flags a Hebrew page declared as English', async () => {
    expect(await rulesFor(`<html lang="en" dir="rtl"><body><p>${HEBREW}</p><a href="/a">הצהרת נגישות</a></body></html>`)).toEqual(['il-html-lang-hebrew']);
  });

  it('flags a Hebrew page without RTL direction', async () => {
    expect(await rulesFor(`<html lang="he"><body><p>${HEBREW}</p><a href="/a">הצהרת נגישות</a></body></html>`)).toEqual(['il-rtl-direction']);
  });

  it('flags LTR islands inside an RTL page', async () => {
    expect(await rulesFor(`<html lang="he" dir="rtl"><body><p dir="ltr">${HEBREW}</p><a href="/a">הצהרת נגישות</a></body></html>`)).toEqual([
      'il-hebrew-ltr-blocks',
    ]);
  });

  it('flags a missing accessibility statement', async () => {
    expect(await rulesFor(`<html lang="he" dir="rtl"><body><p>${HEBREW}</p></body></html>`)).toEqual(['il-accessibility-statement']);
  });

  it('flags justified Hebrew paragraphs', async () => {
    const long = `${HEBREW} ${HEBREW}`;
    expect(await rulesFor(`<html lang="he" dir="rtl"><body><p style="text-align:justify">${long}</p><a href="/a">נגישות</a></body></html>`)).toEqual([
      'il-justified-hebrew',
    ]);
  });

  it('ignores English pages', async () => {
    expect(await rulesFor('<html lang="en"><body><p>Fresh bread every morning, baked in a stone oven.</p></body></html>')).toEqual([]);
  });
});
