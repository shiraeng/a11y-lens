import type { ScanDetail, ScanMode, ScanSummary } from './types';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  createScan: (url: string, mode: ScanMode, maxPages: number) =>
    fetch('/api/scans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, mode, maxPages }),
    }).then((r) => json<{ id: string }>(r)),
  listScans: () => fetch('/api/scans?limit=20').then((r) => json<ScanSummary[]>(r)),
  getScan: (id: string, lang?: string) => fetch(`/api/scans/${id}${lang ? `?lang=${lang}` : ''}`).then((r) => json<ScanDetail>(r)),
  deleteScan: (id: string) => fetch(`/api/scans/${id}`, { method: 'DELETE' }),
  history: (url: string) =>
    fetch(`/api/history?url=${encodeURIComponent(url)}`).then((r) => json<{ id: string; createdAt: string; score: number }[]>(r)),
  reportUrl: (id: string) => `/api/scans/${id}/report.pdf`,
  screenshotUrl: (file: string) => `/api/screenshots/${file}`,
  badgeUrl: (url: string) => `${location.origin}/api/badge?url=${encodeURIComponent(url)}`,
};

export function hostOf(url: string) {
  try {
    const u = new URL(url);
    return u.host + (u.pathname === '/' ? '' : u.pathname);
  } catch {
    return url;
  }
}

export function scoreTone(score?: number) {
  if (score === undefined) return 'none';
  if (score >= 90) return 'good';
  if (score >= 60) return 'fair';
  return 'poor';
}
