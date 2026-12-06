import type { Impact, ImpactCounts } from '../types';

export const IMPACT_LABEL: Record<Impact, string> = {
  critical: 'Critical',
  serious: 'Serious',
  moderate: 'Moderate',
  minor: 'Minor',
};

export function SeverityTag({ impact }: { impact: Impact }) {
  return <span className={`sev sev-${impact}`}>{IMPACT_LABEL[impact]}</span>;
}

export function CountsInline({ counts }: { counts?: ImpactCounts }) {
  if (!counts) return null;
  const parts = (Object.keys(IMPACT_LABEL) as Impact[]).filter((k) => counts[k] > 0);
  if (parts.length === 0) return <span className="muted">No issues</span>;
  return (
    <span className="counts-inline">
      {parts.map((k) => (
        <span key={k} className={`dot-count c-${k}`}>
          <span className="dot" aria-hidden="true" />
          {counts[k]} {k}
        </span>
      ))}
    </span>
  );
}
