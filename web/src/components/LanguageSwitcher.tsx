import { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { translate, type Lang } from '../i18n/translate';

/** Two toggle buttons. Each is labelled in its own language, so it is readable whichever language is active. */
export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const [announcement, setAnnouncement] = useState('');

  function choose(next: Lang) {
    if (next === lang) return;
    setLang(next);
    setAnnouncement(translate(next, 'lang.changed'));
  }

  return (
    <div className="lang-switch" role="group" aria-label={t('lang.label')}>
      <button type="button" className="filter" lang="he" aria-pressed={lang === 'he'} onClick={() => choose('he')}>
        עברית
      </button>
      <button type="button" className="filter" lang="en" aria-pressed={lang === 'en'} onClick={() => choose('en')}>
        English
      </button>
      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </div>
  );
}
