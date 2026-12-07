export type Lang = 'en' | 'he';

export type Impact = 'critical' | 'serious' | 'moderate' | 'minor';

export const IMPACTS: Impact[] = ['critical', 'serious', 'moderate', 'minor'];

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IssueNode {
  /** CSS selector that locates the element */
  target: string;
  /** Trimmed outer HTML of the element */
  html: string;
  /** Human-readable reason the element failed */
  failureSummary?: string;
  /** The same reason in Hebrew, when it was produced at scan time */
  failureSummaryHe?: string;
  /** Position on the full-page screenshot, when the element is visible */
  box?: Box;
  /** True when the element belongs to a widget the site owner does not control (map, chat, cookie banner, embed) */
  isThirdParty: boolean;
  /** Name of that widget, e.g. "Mapbox GL" */
  thirdPartyName?: string;
}

export interface Issue {
  /** Rule id, e.g. "image-alt" or "il-rtl-direction" */
  ruleId: string;
  /** "axe" for WCAG rules from axe-core, "israel" for our Hebrew/RTL/Israeli-regulation rules */
  source: 'axe' | 'israel';
  impact: Impact;
  title: string;
  description: string;
  helpUrl?: string;
  /** WCAG success criteria, e.g. ["1.4.3"] */
  wcag: string[];
  /** Concrete advice on how to fix it */
  fix?: string;
  nodes: IssueNode[];
}

export type ImpactCounts = Record<Impact, number>;

export interface PageResult {
  url: string;
  title: string;
  score: number;
  counts: ImpactCounts;
  passes: number;
  issues: Issue[];
  screenshot?: string;
  pageWidth?: number;
  pageHeight?: number;
  durationMs: number;
  error?: string;
}

export type ScanMode = 'page' | 'site';
export type ScanStatus = 'queued' | 'running' | 'done' | 'failed';

export interface ScanProgress {
  done: number;
  total: number;
  current?: string;
}

export interface ScanSummary {
  id: string;
  url: string;
  mode: ScanMode;
  status: ScanStatus;
  createdAt: string;
  finishedAt?: string;
  score?: number;
  counts?: ImpactCounts;
  pageCount: number;
  progress: ScanProgress;
  error?: string;
}

export interface ScanDiff {
  previousId: string;
  previousScore?: number;
  newRules: string[];
  fixedRules: string[];
}

export interface ScanDetail extends ScanSummary {
  maxPages: number;
  pages: PageResult[];
  diff?: ScanDiff;
}

export function emptyCounts(): ImpactCounts {
  return { critical: 0, serious: 0, moderate: 0, minor: 0 };
}
