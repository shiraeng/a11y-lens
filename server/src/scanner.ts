import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { runIsraelChecks } from './israel-checks.js';
import { detectThirdParty, type DetectItem } from './third-party.js';
import { FIXES, wcagFromTags } from './fixes.js';
import { countByImpact, scoreIssues } from './scoring.js';
import { allowPrivateUrls, isPublicHost } from './url-guard.js';
import type { Box, Impact, Issue, PageResult, ScanProgress } from './types.js';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const NAV_TIMEOUT = Number(process.env.SCAN_NAV_TIMEOUT_MS ?? 30_000);
const MAX_SCREENSHOT_HEIGHT = 8_000;
const SKIP_EXTENSIONS = /\.(pdf|jpe?g|png|gif|webp|svg|zip|rar|docx?|xlsx?|pptx?|mp[34]|avi|mov|exe|dmg)$/i;

let browserPromise: Promise<Browser> | null = null;

export function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    browserPromise.then((b) => b.on('disconnected', () => (browserPromise = null))).catch(() => (browserPromise = null));
  }
  return browserPromise;
}

export async function closeBrowser(): Promise<void> {
  if (browserPromise) {
    const b = await browserPromise.catch(() => null);
    browserPromise = null;
    await b?.close();
  }
}

/** A fresh, isolated browser context with the SSRF guard on every request. */
export async function newScanContext(): Promise<BrowserContext> {
  const browser = await getBrowser();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 A11yLens/1.0',
    ignoreHTTPSErrors: true,
  });
  // tsx/esbuild may wrap functions with a __name helper; make it a no-op inside the page.
  await context.addInitScript('globalThis.__name = (f) => f;');
  if (!allowPrivateUrls()) {
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
      if (await isPublicHost(url.hostname)) return route.continue();
      return route.abort('blockedbyclient');
    });
  }
  return context;
}

/** Positions of elements on the page. For an element inside an iframe, the iframe's own box is used. */
async function boxesFor(page: Page, selectors: string[]): Promise<(Box | undefined)[]> {
  return page.evaluate((sels) => {
    return sels.map((sel) => {
      try {
        const el = document.querySelector(sel);
        if (!el) return undefined;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return undefined;
        return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
      } catch {
        return undefined;
      }
    });
  }, selectors);
}

async function runAxe(page: Page): Promise<{ issues: Issue[]; passes: number }> {
  // @axe-core/playwright is typed against its own playwright-core copy; the runtime objects are identical.
  type AxePage = ConstructorParameters<typeof AxeBuilder>[0]['page'];
  const results = await new AxeBuilder({ page: page as unknown as AxePage }).withTags(WCAG_TAGS).analyze();
  const issues: Issue[] = results.violations.map((v) => ({
    ruleId: v.id,
    source: 'axe',
    impact: (v.impact ?? 'minor') as Impact,
    title: v.help,
    description: v.description,
    helpUrl: v.helpUrl,
    wcag: wcagFromTags(v.tags),
    fix: FIXES[v.id],
    nodes: v.nodes.slice(0, 25).map((n) => ({
      // axe targets are arrays when an element is inside an iframe / shadow root; keep the last hop.
      target: String(n.target[n.target.length - 1] ?? ''),
      html: n.html.replace(/\s+/g, ' ').slice(0, 300),
      failureSummary: n.failureSummary,
      isThirdParty: false,
    })),
  }));

  const flat = issues.flatMap((i) => i.nodes);
  // Same order as `flat`. Inside an iframe, axe's target is [iframeSelector, ...innerSelectors].
  const items: DetectItem[] = results.violations.flatMap((v) =>
    v.nodes.slice(0, 25).map((n) => ({
      target: String(n.target[n.target.length - 1] ?? ''),
      frame: n.target.length > 1 && typeof n.target[0] === 'string' ? n.target[0] : undefined,
    })),
  );
  const [boxes, owners] = await Promise.all([
    boxesFor(page, items.map((it) => it.frame ?? it.target)),
    detectThirdParty(page, items),
  ]);
  flat.forEach((n, i) => {
    n.box = boxes[i];
    n.isThirdParty = owners[i] !== null;
    n.thirdPartyName = owners[i] ?? undefined;
  });
  return { issues, passes: results.passes.length };
}

async function collectLinks(page: Page, origin: string): Promise<string[]> {
  const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).href));
  const out = new Set<string>();
  for (const href of hrefs) {
    try {
      const u = new URL(href);
      if (u.origin !== origin || SKIP_EXTENSIONS.test(u.pathname)) continue;
      out.add(canonicalUrl(u.toString()));
    } catch {
      /* ignore malformed links */
    }
  }
  return [...out];
}

/** Treats /, /index.html and /#top as the same page so the crawler does not scan it twice. */
export function canonicalUrl(href: string): string {
  const u = new URL(href);
  u.hash = '';
  u.pathname = u.pathname.replace(/\/index\.html?$/i, '/');
  return u.toString();
}

const SEVERITY_ORDER: Record<Impact, number> = { critical: 0, serious: 1, moderate: 2, minor: 3 };

export interface PageScanOutput {
  result: PageResult;
  links: string[];
}

/** Opens one URL, runs all checks, and optionally saves a full-page screenshot. */
export async function scanPage(context: BrowserContext, url: string, screenshotFile?: string): Promise<PageScanOutput> {
  const started = Date.now();
  const page = await context.newPage();
  try {
    const response = await page.goto(url, { waitUntil: 'load', timeout: NAV_TIMEOUT });
    if (!response) throw new Error('The page did not respond.');
    if (response.status() >= 400) throw new Error(`The server answered with HTTP ${response.status()}.`);
    await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);

    const finalUrl = page.url();
    const [{ issues: axeIssues, passes }, israelIssues] = await Promise.all([runAxe(page), runIsraelChecks(page)]);
    const issues = [...axeIssues, ...israelIssues].sort(
      (a, b) => SEVERITY_ORDER[a.impact] - SEVERITY_ORDER[b.impact] || b.nodes.length - a.nodes.length,
    );

    const size = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    let screenshot: string | undefined;
    if (screenshotFile) {
      await mkdir(path.dirname(screenshotFile), { recursive: true });
      const height = Math.min(size.height, MAX_SCREENSHOT_HEIGHT);
      await page.screenshot({
        path: screenshotFile,
        type: 'jpeg',
        quality: 70,
        fullPage: true,
        clip: { x: 0, y: 0, width: Math.min(size.width, 1280), height },
      });
      screenshot = path.basename(screenshotFile);
    }

    return {
      result: {
        url: finalUrl,
        title: (await page.title()) || finalUrl,
        score: scoreIssues(issues),
        counts: countByImpact(issues),
        passes,
        issues,
        screenshot,
        pageWidth: Math.min(size.width, 1280),
        pageHeight: Math.min(size.height, MAX_SCREENSHOT_HEIGHT),
        durationMs: Date.now() - started,
      },
      links: await collectLinks(page, new URL(finalUrl).origin),
    };
  } catch (err) {
    return {
      result: {
        url,
        title: url,
        score: 0,
        counts: { critical: 0, serious: 0, moderate: 0, minor: 0 },
        passes: 0,
        issues: [],
        durationMs: Date.now() - started,
        error: friendlyError(err),
      },
      links: [],
    };
  } finally {
    await page.close().catch(() => undefined);
  }
}

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/ERR_NAME_NOT_RESOLVED/.test(msg)) return 'The domain could not be found. Check the address for typos.';
  if (/ERR_BLOCKED_BY_CLIENT/.test(msg)) return 'This address points to a private network and was blocked.';
  if (/Timeout/i.test(msg)) return 'The page took too long to load.';
  if (/ERR_CONNECTION_REFUSED/.test(msg)) return 'The server refused the connection.';
  return msg.split('\n')[0];
}

export interface SiteScanOptions {
  mode: 'page' | 'site';
  maxPages: number;
  /** Directory for screenshots; omit to skip screenshots (e.g. in the CLI). */
  screenshotDir?: string;
  screenshotPrefix?: string;
  concurrency?: number;
  onProgress?: (p: ScanProgress) => void;
}

/**
 * Scans a single page, or crawls a site breadth-first (same origin only)
 * with a small pool of parallel workers.
 */
export async function scanSite(startUrl: string, opts: SiteScanOptions): Promise<PageResult[]> {
  const context = await newScanContext();
  const limit = opts.mode === 'page' ? 1 : Math.max(1, opts.maxPages);
  const start = canonicalUrl(startUrl);
  const queue: string[] = [start];
  const seen = new Set<string>([start]);
  const results: PageResult[] = [];
  let index = 0;
  let active = 0;

  const report = (current?: string) =>
    opts.onProgress?.({ done: results.length, total: Math.min(limit, Math.max(seen.size, results.length + active)), current });

  try {
    const worker = async () => {
      while (results.length + active < limit) {
        const url = queue.shift();
        if (!url) {
          if (active === 0) return;
          await new Promise((r) => setTimeout(r, 100));
          continue;
        }
        active += 1;
        const n = index++;
        report(url);
        const file = opts.screenshotDir ? path.join(opts.screenshotDir, `${opts.screenshotPrefix ?? 'shot'}-${n}.jpg`) : undefined;
        const { result, links } = await scanPage(context, url, file);
        active -= 1;
        results.push(result);
        if (opts.mode === 'site') {
          for (const link of links) {
            if (!seen.has(link) && seen.size < limit * 3) {
              seen.add(link);
              queue.push(link);
            }
          }
        }
        report();
      }
    };
    await Promise.all(Array.from({ length: opts.mode === 'page' ? 1 : opts.concurrency ?? 3 }, worker));
  } finally {
    await context.close().catch(() => undefined);
  }
  return results;
}
