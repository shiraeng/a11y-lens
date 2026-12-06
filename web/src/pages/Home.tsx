import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, hostOf, scoreTone } from '../api';
import { Ltr } from '../components/Ltr';
import { CountsInline } from '../components/Severity';
import { useI18n } from '../i18n/I18nProvider';
import type { ScanMode, ScanSummary } from '../types';

export default function Home() {
  const { t, ago } = useI18n();
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [mode, setMode] = useState<ScanMode>('page');
  const [maxPages, setMaxPages] = useState(10);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<ScanSummary[] | null>(null);

  useEffect(() => {
    api.listScans().then(setRecent).catch(() => setRecent([]));
  }, []);

  async function start(target: string, scanMode = mode) {
    setError(null);
    setBusy(true);
    try {
      const { id } = await api.createScan(target, scanMode, maxPages);
      navigate(`/scans/${id}`);
    } catch (err) {
      // Messages from the server are in English; only our own fallback is translated.
      setError(err instanceof Error && err.message ? err.message : t('form.errorStart'));
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError(t('form.errorRequired'));
      return;
    }
    start(url);
  }

  const checks = [
    { title: t('checks.wcag.title'), body: t('checks.wcag.body') },
    { title: t('checks.he.title'), body: t('checks.he.body') },
    { title: t('checks.il.title'), body: t('checks.il.body') },
  ];

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <h1 id="hero-title">{t('home.title')}</h1>
          <p className="lede">{t('home.lede')}</p>
        </div>
        <div className="tactile">
          <form className="wrap scan-form" onSubmit={onSubmit} noValidate>
            <div className="field url-field">
              <label htmlFor="url">{t('form.url')}</label>
              <input
                id="url"
                type="url"
                dir="ltr"
                inputMode="url"
                autoComplete="url"
                placeholder={t('form.urlPlaceholder')}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'url-error' : undefined}
              />
            </div>
            <fieldset className="field mode-field">
              <legend>{t('form.mode')}</legend>
              <div className="segmented">
                <label>
                  <input type="radio" name="mode" value="page" checked={mode === 'page'} onChange={() => setMode('page')} />
                  <span>{t('form.mode.page')}</span>
                </label>
                <label>
                  <input type="radio" name="mode" value="site" checked={mode === 'site'} onChange={() => setMode('site')} />
                  <span>{t('form.mode.site')}</span>
                </label>
              </div>
            </fieldset>
            {mode === 'site' && (
              <div className="field pages-field">
                <label htmlFor="max-pages">{t('form.upTo')}</label>
                <select id="max-pages" value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value))}>
                  {[5, 10, 15, 25].map((n) => (
                    <option key={n} value={n}>
                      {t('form.pages', { n })}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? t('form.starting') : t('form.scan')}
            </button>
            {error && (
              <p id="url-error" className="form-error" role="alert">
                {error}
              </p>
            )}
          </form>
        </div>
        <div className="wrap demo-line">
          {t('demo.prefix')}{' '}
          <button type="button" className="link-btn" onClick={() => start(`${location.origin}/demo/`, 'site')} disabled={busy}>
            {t('demo.button')}
          </button>{' '}
          {t('demo.suffix')}
        </div>
      </section>

      <section className="wrap checks" aria-labelledby="checks-title">
        <h2 id="checks-title">{t('checks.title')}</h2>
        <dl>
          {checks.map((c) => (
            <div key={c.title}>
              <dt>{c.title}</dt>
              <dd>{c.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap recent" aria-labelledby="recent-title">
        <h2 id="recent-title">{t('recent.title')}</h2>
        {recent === null ? (
          <p className="muted">{t('recent.loading')}</p>
        ) : recent.length === 0 ? (
          <p className="muted">{t('recent.empty')}</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t('recent.address')}</th>
                <th scope="col">{t('recent.score')}</th>
                <th scope="col">{t('recent.types')}</th>
                <th scope="col">{t('recent.scanned')}</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link to={`/scans/${s.id}`}>
                      <Ltr>{hostOf(s.url)}</Ltr>
                    </Link>
                    <span className="muted small"> · {s.mode === 'site' ? t('recent.pages', { n: s.pageCount || '…' }) : t('recent.single')}</span>
                  </td>
                  <td>
                    {s.status === 'done' ? (
                      <span className={`score-chip tone-${scoreTone(s.score)}`}>{s.score}</span>
                    ) : (
                      <span className="muted">{s.status === 'failed' ? t('recent.failed') : t('recent.scanning')}</span>
                    )}
                  </td>
                  <td>
                    <CountsInline counts={s.counts} />
                  </td>
                  <td className="muted">{ago(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
