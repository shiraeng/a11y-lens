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
  getScan: (id: string) => fetch(`/api/scans/${id}`).then((r) => json<ScanDetail>(r)),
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

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function scoreTone(score?: number) {
  if (score === undefined) return 'none';
  if (score >= 90) return 'good';
  if (score >= 60) return 'fair';
  return 'poor';
}
