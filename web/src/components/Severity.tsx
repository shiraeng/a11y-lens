import type { Impact, ImpactCounts } from '../types';
import { useI18n } from '../i18n/I18nProvider';

export function useImpactLabel() {
  const { t } = useI18n();
  return (impact: Impact) => t(`sev.${impact}` as const);
}

export function SeverityTag({ impact }: { impact: Impact }) {
  const label = useImpactLabel();
  return <span className={`sev sev-${impact}`}>{label(impact)}</span>;
}

export function CountsInline({ counts }: { counts?: ImpactCounts }) {
  const { t } = useI18n();
  const label = useImpactLabel();
  if (!counts) return null;
  const parts = (['critical', 'serious', 'moderate', 'minor'] as const).filter((k) => counts[k] > 0);
  if (parts.length === 0) return <span className="muted">{t('counts.none')}</span>;
  return (
    <span className="counts-inline">
      {parts.map((k) => (
        <span key={k} className={`dot-count c-${k}`}>
          <span className="dot" aria-hidden="true" />
          {counts[k]} {label(k).toLowerCase()}
        </span>
      ))}
    </span>
  );
}
