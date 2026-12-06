import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { scans, SCREENSHOT_DIR } from './db.js';
import { enqueueScan, queueStats } from './jobs.js';
import { assertScannable, BlockedUrlError, normalizeUrl } from './url-guard.js';
import { badgeSvg, reportPdf } from './report.js';
import { localizeScan, resolveLang } from './i18n.js';
import type { ScanDetail, ScanDiff } from './types.js';

const here = path.dirname(fileURLToPath(import.meta.url));

const CreateScanBody = z.object({
  url: z.string().min(1, 'Enter a web address.').max(2048),
  mode: z.enum(['page', 'site']).default('page'),
  maxPages: z.coerce.number().int().min(1).max(25).default(10),
});

function diffWithPrevious(scan: ScanDetail): ScanDiff | undefined {
  if (scan.status !== 'done') return undefined;
  const prev = scans.previousOf(scan);
  if (!prev) return undefined;
  const rules = (s: ScanDetail) => new Set(s.pages.flatMap((p) => p.issues.map((i) => i.ruleId)));
  const now = rules(scan);
  const before = rules(prev);
  return {
    previousId: prev.id,
    previousScore: prev.score,
    newRules: [...now].filter((r) => !before.has(r)),
    fixedRules: [...before].filter((r) => !now.has(r)),
  };
}

/** Wraps async handlers so thrown errors reach the error middleware. */
const h =
  (fn: (req: Request, res: Response) => Promise<unknown> | unknown) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res)).catch(next);

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, queue: queueStats() }));

  app.post(
    '/api/scans',
    h(async (req, res) => {
      const body = CreateScanBody.parse(req.body);
      const url = await assertScannable(body.url);
      const id = enqueueScan(url.toString(), body.mode, body.mode === 'page' ? 1 : body.maxPages);
      res.status(202).location(`/api/scans/${id}`).json({ id });
    }),
  );

  app.get('/api/scans', (req, res) => {
    const limit = Math.min(100, Number(req.query.limit) || 30);
    res.json(scans.list(limit));
  });

  app.get('/api/scans/:id', (req, res) => {
    const scan = scans.get(req.params.id);
    if (!scan) return res.status(404).json({ error: 'Scan not found.' });
    // Fix texts come back in the requested language: ?lang=he, or the Accept-Language header, else English.
    const lang = resolveLang(req.query.lang, req.get('accept-language'));
    res.vary('Accept-Language').json({ ...localizeScan(scan, lang), diff: diffWithPrevious(scan) });
  });

  app.delete(
    '/api/scans/:id',
    h(async (req, res) => {
      const id = String(req.params.id);
      const files = scans.screenshotsOf(id);
      if (!scans.delete(id)) return res.status(404).json({ error: 'Scan not found.' });
      await Promise.all(files.map((f) => unlink(path.join(SCREENSHOT_DIR, f)).catch(() => undefined)));
      res.status(204).end();
    }),
  );

  app.get(
    '/api/scans/:id/report.pdf',
    h(async (req, res) => {
      const scan = scans.get(String(req.params.id));
      if (!scan || scan.status !== 'done') return res.status(404).json({ error: 'No finished scan with that id.' });
      const pdf = await reportPdf(scan);
      const host = new URL(scan.url).hostname.replace(/[^a-z0-9.-]/gi, '');
      res.type('application/pdf').setHeader('Content-Disposition', `attachment; filename="a11y-report-${host}.pdf"`).send(pdf);
    }),
  );

  app.get('/api/history', (req, res) => {
    const raw = String(req.query.url ?? '');
    if (!raw) return res.status(400).json({ error: 'Pass ?url=' });
    res.json(scans.history(normalizeUrl(raw).toString()));
  });

  app.get('/api/badge', (req, res) => {
    let score: number | undefined;
    try {
      score = scans.latestDone(normalizeUrl(String(req.query.url ?? '')).toString())?.score;
    } catch {
      score = undefined;
    }
    res.type('image/svg+xml').setHeader('Cache-Control', 'max-age=300').send(badgeSvg(score));
  });

  app.use('/api/screenshots', express.static(SCREENSHOT_DIR, { maxAge: '7d', fallthrough: false }));

  // A deliberately broken Hebrew demo website (a ceramics studio), so the scanner can be tried offline.
  app.use('/demo', express.static(path.resolve(here, '../demo')));

  // In production the API also serves the built React app.
  const webDist = path.resolve(here, '../../web/dist');
  if (existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0]?.message ?? 'Invalid request.' });
    if (err instanceof BlockedUrlError) return res.status(400).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return app;
}
