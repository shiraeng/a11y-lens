import { randomUUID } from 'node:crypto';
import { scans, SCREENSHOT_DIR } from './db.js';
import { scanSite } from './scanner.js';
import { averageScore, sumCounts } from './scoring.js';
import type { ScanMode } from './types.js';

/**
 * A tiny in-process job queue. Scans run in the background so the HTTP
 * request returns immediately (202 Accepted); the client polls for progress.
 * Headless Chrome is memory-hungry, so only a few scans run at once.
 */
const MAX_PARALLEL_SCANS = Number(process.env.MAX_PARALLEL_SCANS ?? 2);
const waiting: string[] = [];
let running = 0;

export function enqueueScan(url: string, mode: ScanMode, maxPages: number): string {
  const id = randomUUID();
  scans.create(id, url, mode, maxPages);
  waiting.push(id);
  pump();
  return id;
}

function pump(): void {
  while (running < MAX_PARALLEL_SCANS && waiting.length > 0) {
    const id = waiting.shift()!;
    running += 1;
    runScan(id).finally(() => {
      running -= 1;
      pump();
    });
  }
}

async function runScan(id: string): Promise<void> {
  const scan = scans.get(id);
  if (!scan) return;
  scans.setStatus(id, 'running');
  try {
    const pages = await scanSite(scan.url, {
      mode: scan.mode,
      maxPages: scan.maxPages,
      screenshotDir: SCREENSHOT_DIR,
      screenshotPrefix: id,
      onProgress: (p) => scans.setProgress(id, p),
    });
    const ok = pages.filter((p) => !p.error);
    if (ok.length === 0) {
      scans.setStatus(id, 'failed', pages[0]?.error ?? 'No pages could be scanned.');
      return;
    }
    scans.complete(id, pages, averageScore(ok.map((p) => p.score)), sumCounts(ok.map((p) => p.counts)));
  } catch (err) {
    scans.setStatus(id, 'failed', err instanceof Error ? err.message : String(err));
  }
}

export function queueStats() {
  return { running, waiting: waiting.length };
}
