import type { ScanDetail } from './types';

/** One row per failing element, so the file can be sorted and filtered in a spreadsheet. */
export interface ExportRow {
  page: string;
  ruleId: string;
  source: 'axe' | 'israel';
  impact: string;
  wcag: string;
  title: string;
  selector: string;
  thirdParty: boolean;
  thirdPartyName: string;
  fix: string;
}

export const CSV_COLUMNS: (keyof ExportRow)[] = ['page', 'ruleId', 'source', 'impact', 'wcag', 'title', 'selector', 'thirdParty', 'thirdPartyName', 'fix'];

/** Removes the invisible direction marks the server wraps around code in Hebrew fix texts. */
export function cleanText(s: string | undefined): string {
  return (s ?? '').replace(/[⁦⁧⁨⁩‎‏]/g, '');
}

export function toRows(scan: ScanDetail): ExportRow[] {
  return scan.pages.flatMap((page) =>
    page.issues.flatMap((issue) =>
      issue.nodes.map((node) => ({
        page: page.url,
        ruleId: issue.ruleId,
        source: issue.source,
        impact: issue.impact,
        wcag: issue.wcag.join(' '),
        title: issue.title,
        selector: node.target,
        thirdParty: node.isThirdParty,
        thirdPartyName: node.thirdPartyName ?? '',
        fix: cleanText(issue.fix),
      })),
    ),
  );
}

export function toJson(scan: ScanDetail): string {
  return JSON.stringify(
    {
      url: scan.url,
      scannedAt: scan.finishedAt ?? scan.createdAt,
      score: scan.score,
      issues: toRows(scan),
    },
    null,
    2,
  );
}

/** Quotes a cell when needed, and defuses spreadsheet formulas (a cell starting with = + - @). */
export function csvCell(value: string | number | boolean): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Starts with a byte order mark so Excel opens Hebrew text correctly. */
export function toCsv(scan: ScanDetail): string {
  const lines = [CSV_COLUMNS.join(','), ...toRows(scan).map((r) => CSV_COLUMNS.map((c) => csvCell(r[c])).join(','))];
  return '﻿' + lines.join('\r\n') + '\r\n';
}

export function exportFileName(scan: ScanDetail, ext: 'json' | 'csv'): string {
  let host = 'scan';
  try {
    host = new URL(scan.url).hostname.replace(/[^a-z0-9.-]/gi, '-');
  } catch {
    /* keep default */
  }
  return `a11y-lens-${host}-${(scan.finishedAt ?? scan.createdAt).slice(0, 10)}.${ext}`;
}

export function downloadText(name: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
