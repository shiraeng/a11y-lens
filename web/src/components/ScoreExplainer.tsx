import { useI18n } from '../i18n/I18nProvider';

export function ScoreExplainer() {
  const { t } = useI18n();
  return (
    <details className="how-score">
      <summary>{t('score.how')}</summary>
      <p>{t('score.how.p1')}</p>
      <p>
        {t('score.how.p2.before')}
        <strong>30%</strong>
        {t('score.how.p2.after', { filter: t('filter.hideThirdParty') })}
      </p>
    </details>
  );
}
