import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, hostOf, scoreTone, timeAgo } from '../api';
import { CountsInline } from '../components/Severity';
import type { ScanMode, ScanSummary } from '../types';

const CHECKS = [
  {
    title: 'WCAG 2.2 AA',
    body: 'Over 90 rules from axe-core, the engine used by Microsoft, Google and the US government: contrast, alt text, labels, keyboard access, ARIA.',
  },
  {
    title: 'Hebrew and RTL',
    body: 'Pages written in Hebrew but declared as English, missing dir="rtl", Hebrew paragraphs forced left-to-right, justified Hebrew text.',
  },
  {
    title: 'Israeli regulations',
    body: 'Israeli accessibility regulations require a published accessibility statement (הצהרת נגישות). Every page is checked for a link to one.',
  },
];

export default function Home() {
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
      setError(err instanceof Error ? err.message : 'The scan could not be started.');
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError('Enter the address of the website you want to scan.');
      return;
    }
    start(url);
  }

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <h1 id="hero-title">Find out who can’t use your website.</h1>
          <p className="lede">
            One in five people lives with a disability. A11y Lens opens your site in a real browser, finds the barriers that stop them, and shows
            you exactly where they are and how to fix them.
          </p>
        </div>
        <div className="tactile">
          <form className="wrap scan-form" onSubmit={onSubmit} noValidate>
            <div className="field url-field">
              <label htmlFor="url">Website address</label>
              <input
                id="url"
                type="url"
                inputMode="url"
                autoComplete="url"
                placeholder="example.co.il"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'url-error' : undefined}
              />
            </div>
            <fieldset className="field mode-field">
              <legend>What to scan</legend>
              <div className="segmented">
                <label>
                  <input type="radio" name="mode" value="page" checked={mode === 'page'} onChange={() => setMode('page')} />
                  <span>This page</span>
                </label>
                <label>
                  <input type="radio" name="mode" value="site" checked={mode === 'site'} onChange={() => setMode('site')} />
                  <span>Whole site</span>
                </label>
              </div>
            </fieldset>
            {mode === 'site' && (
              <div className="field pages-field">
                <label htmlFor="max-pages">Up to</label>
                <select id="max-pages" value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value))}>
                  {[5, 10, 15, 25].map((n) => (
                    <option key={n} value={n}>
                      {n} pages
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? 'Starting…' : 'Scan'}
            </button>
            {error && (
              <p id="url-error" className="form-error" role="alert">
                {error}
              </p>
            )}
          </form>
        </div>
        <div className="wrap demo-line">
          No site handy?{' '}
          <button type="button" className="link-btn" onClick={() => start(`${location.origin}/demo/`, 'site')} disabled={busy}>
            Scan the demo bakery site
          </button>{' '}
          – a small Hebrew website with problems planted on purpose.
        </div>
      </section>

      <section className="wrap checks" aria-labelledby="checks-title">
        <h2 id="checks-title">What gets checked</h2>
        <dl>
          {CHECKS.map((c) => (
            <div key={c.title}>
              <dt>{c.title}</dt>
              <dd>{c.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap recent" aria-labelledby="recent-title">
        <h2 id="recent-title">Recent scans</h2>
        {recent === null ? (
          <p className="muted">Loading…</p>
        ) : recent.length === 0 ? (
          <p className="muted">Scans you run will appear here, so you can compare results over time.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Address</th>
                <th scope="col">Score</th>
                <th scope="col">Issue types</th>
                <th scope="col">Scanned</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((s) => (
                <tr key={s.id}>
                  <td>
                    <Link to={`/scans/${s.id}`}>{hostOf(s.url)}</Link>
                    <span className="muted small"> · {s.mode === 'site' ? `${s.pageCount || '…'} pages` : 'single page'}</span>
                  </td>
                  <td>
                    {s.status === 'done' ? (
                      <span className={`score-chip tone-${scoreTone(s.score)}`}>{s.score}</span>
                    ) : (
                      <span className="muted">{s.status === 'failed' ? 'Failed' : 'Scanning…'}</span>
                    )}
                  </td>
                  <td>
                    <CountsInline counts={s.counts} />
                  </td>
                  <td className="muted">{timeAgo(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
