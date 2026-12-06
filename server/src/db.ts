import Database from 'better-sqlite3';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import type { ImpactCounts, PageResult, ScanDetail, ScanMode, ScanProgress, ScanStatus, ScanSummary } from './types.js';

export const DATA_DIR = path.resolve(process.env.DATA_DIR ?? 'data');
export const SCREENSHOT_DIR = path.join(DATA_DIR, 'screenshots');
mkdirSync(SCREENSHOT_DIR, { recursive: true });

const db = new Database(process.env.DB_FILE ?? path.join(DATA_DIR, 'a11y-lens.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS scans (
    id           TEXT PRIMARY KEY,
    url          TEXT NOT NULL,
    mode         TEXT NOT NULL CHECK (mode IN ('page', 'site')),
    max_pages    INTEGER NOT NULL DEFAULT 1,
    status       TEXT NOT NULL CHECK (status IN ('queued', 'running', 'done', 'failed')),
    created_at   TEXT NOT NULL,
    finished_at  TEXT,
    score        INTEGER,
    counts_json  TEXT,
    progress_json TEXT NOT NULL DEFAULT '{"done":0,"total":1}',
    error        TEXT
  );
  CREATE INDEX IF NOT EXISTS ix_scans_url_created ON scans (url, created_at DESC);

  CREATE TABLE IF NOT EXISTS pages (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id      TEXT NOT NULL REFERENCES scans (id) ON DELETE CASCADE,
    position     INTEGER NOT NULL,
    result_json  TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ix_pages_scan ON pages (scan_id, position);
`);

interface ScanRow {
  id: string;
  url: string;
  mode: ScanMode;
  max_pages: number;
  status: ScanStatus;
  created_at: string;
  finished_at: string | null;
  score: number | null;
  counts_json: string | null;
  progress_json: string;
  error: string | null;
  page_count?: number;
}

function toSummary(row: ScanRow): ScanSummary {
  return {
    id: row.id,
    url: row.url,
    mode: row.mode,
    status: row.status,
    createdAt: row.created_at,
    finishedAt: row.finished_at ?? undefined,
    score: row.score ?? undefined,
    counts: row.counts_json ? (JSON.parse(row.counts_json) as ImpactCounts) : undefined,
    pageCount: row.page_count ?? 0,
    progress: JSON.parse(row.progress_json) as ScanProgress,
    error: row.error ?? undefined,
  };
}

const SELECT_SUMMARY = `
  SELECT s.*, (SELECT COUNT(*) FROM pages p WHERE p.scan_id = s.id) AS page_count
  FROM scans s`;

/** Scans saved before third-party detection existed have no flag on their nodes. */
function withDefaults(page: PageResult): PageResult {
  for (const issue of page.issues) for (const node of issue.nodes) node.isThirdParty ??= false;
  return page;
}

export const scans = {
  create(id: string, url: string, mode: ScanMode, maxPages: number): void {
    db.prepare(
      `INSERT INTO scans (id, url, mode, max_pages, status, created_at, progress_json)
       VALUES (?, ?, ?, ?, 'queued', ?, ?)`,
    ).run(id, url, mode, maxPages, new Date().toISOString(), JSON.stringify({ done: 0, total: mode === 'page' ? 1 : maxPages }));
  },

  setStatus(id: string, status: ScanStatus, error?: string): void {
    const finished = status === 'done' || status === 'failed' ? new Date().toISOString() : null;
    db.prepare('UPDATE scans SET status = ?, error = ?, finished_at = COALESCE(?, finished_at) WHERE id = ?').run(
      status,
      error ?? null,
      finished,
      id,
    );
  },

  setProgress(id: string, progress: ScanProgress): void {
    db.prepare('UPDATE scans SET progress_json = ? WHERE id = ?').run(JSON.stringify(progress), id);
  },

  /** Saves all page results and the totals in one transaction. */
  complete: db.transaction((id: string, pages: PageResult[], score: number | undefined, counts: ImpactCounts) => {
    const insert = db.prepare('INSERT INTO pages (scan_id, position, result_json) VALUES (?, ?, ?)');
    pages.forEach((p, i) => insert.run(id, i, JSON.stringify(p)));
    db.prepare(
      `UPDATE scans SET status = 'done', score = ?, counts_json = ?, finished_at = ?, progress_json = ? WHERE id = ?`,
    ).run(score ?? null, JSON.stringify(counts), new Date().toISOString(), JSON.stringify({ done: pages.length, total: pages.length }), id);
  }),

  list(limit = 30): ScanSummary[] {
    return (db.prepare(`${SELECT_SUMMARY} ORDER BY s.created_at DESC LIMIT ?`).all(limit) as ScanRow[]).map(toSummary);
  },

  get(id: string): ScanDetail | undefined {
    const row = db.prepare(`${SELECT_SUMMARY} WHERE s.id = ?`).get(id) as ScanRow | undefined;
    if (!row) return undefined;
    const pages = (db.prepare('SELECT result_json FROM pages WHERE scan_id = ? ORDER BY position').all(id) as { result_json: string }[]).map(
      (r) => withDefaults(JSON.parse(r.result_json) as PageResult),
    );
    return { ...toSummary(row), maxPages: row.max_pages, pages };
  },

  /** The most recent finished scan of the same URL, before the given scan. */
  previousOf(scan: ScanSummary): ScanDetail | undefined {
    const row = db
      .prepare(`SELECT id FROM scans WHERE url = ? AND status = 'done' AND created_at < ? ORDER BY created_at DESC LIMIT 1`)
      .get(scan.url, scan.createdAt) as { id: string } | undefined;
    return row ? scans.get(row.id) : undefined;
  },

  history(url: string, limit = 50): { id: string; createdAt: string; score: number }[] {
    return (
      db
        .prepare(`SELECT id, created_at, score FROM scans WHERE url = ? AND status = 'done' ORDER BY created_at DESC LIMIT ?`)
        .all(url, limit) as { id: string; created_at: string; score: number }[]
    )
      .reverse()
      .map((r) => ({ id: r.id, createdAt: r.created_at, score: r.score }));
  },

  latestDone(url: string): ScanSummary | undefined {
    const row = db
      .prepare(`${SELECT_SUMMARY} WHERE s.url = ? AND s.status = 'done' ORDER BY s.created_at DESC LIMIT 1`)
      .get(url) as ScanRow | undefined;
    return row ? toSummary(row) : undefined;
  },

  screenshotsOf(id: string): string[] {
    return scans.get(id)?.pages.map((p) => p.screenshot).filter((s): s is string => Boolean(s)) ?? [];
  },

  delete(id: string): boolean {
    return db.prepare('DELETE FROM scans WHERE id = ?').run(id).changes > 0;
  },

  /** Scans that were in flight when the server stopped can never finish. */
  failInterrupted(): number {
    return db
      .prepare(`UPDATE scans SET status = 'failed', error = 'The server restarted before this scan finished.' WHERE status IN ('queued', 'running')`)
      .run().changes;
  },
};
