import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, hostOf, scoreTone, timeAgo } from '../api';
import { IssueList } from '../components/IssueList';
import { ScreenshotView } from '../components/ScreenshotView';
import { IMPACT_LABEL } from '../components/Severity';
import { ScoreExplainer } from '../components/ScoreExplainer';
import { Sparkline } from '../components/Sparkline';
import { IMPACTS, type Impact, type ScanDetail } from '../types';

type SourceFilter = 'all' | 'axe' | 'israel';

function grade(score: number) {
  return score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
}

export default function ScanPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ id: string; createdAt: string; score: number }[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [severities, setSeverities] = useState<Set<Impact>>(new Set(IMPACTS));
  const [source, setSource] = useState<SourceFilter>('all');
  const [hideThirdParty, setHideThirdParty] = useState(false);
  const [activeRule, setActiveRule] = useState<string | null>(null);
  const [activeNode, setActiveNode] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Poll while the scan runs.
  useEffect(() => {
    let stop = false;
    let timer: number | undefined;
    setScan(null);
    setError(null);
    setPageIndex(0);
    setActiveRule(null);
    const load = async () => {
      try {
        const s = await api.getScan(id);
        if (stop) return;
        setScan(s);
        if (s.status === 'queued' || s.status === 'running') timer = window.setTimeout(load, 1000);
        else if (s.status === 'done') api.history(s.url).then((h) => !stop && setHistory(h)).catch(() => undefined);
      } catch (err) {
        if (!stop) setError(err instanceof Error ? err.message : 'Could not load this scan.');
      }
    };
    load();
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [id]);

  const page = scan?.pages[pageIndex];
  const thirdPartyCount = useMemo(() => (page?.issues ?? []).reduce((n, i) => n + i.nodes.filter((x) => x.isThirdParty).length, 0), [page]);
  const issues = useMemo(
    () =>
      (page?.issues ?? [])
        .filter((i) => severities.has(i.impact) && (source === 'all' || i.source === source))
        // Hiding third-party removes those elements from each issue, and issues left with no elements disappear.
        .map((i) => (hideThirdParty ? { ...i, nodes: i.nodes.filter((n) => !n.isThirdParty) } : i))
        .filter((i) => i.nodes.length > 0),
    [page, severities, source, hideThirdParty],
  );

  if (error) {
    return (
      <div className="wrap state">
        <h1>Scan not found</h1>
        <p>{error}</p>
        <Link to="/" className="btn">
          Start a new scan
        </Link>
      </div>
    );
  }
  if (!scan) return <div className="wrap state muted">Loading…</div>;

  if (scan.status === 'queued' || scan.status === 'running') {
    const pct = Math.round((scan.progress.done / Math.max(1, scan.progress.total)) * 100);
    return (
      <div className="wrap state" aria-live="polite">
        <p className="eyebrow-url">{hostOf(scan.url)}</p>
        <h1>{scan.status === 'queued' ? 'Waiting for a free scanner…' : 'Scanning…'}</h1>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Scan progress">
          <div style={{ width: `${Math.max(4, pct)}%` }} />
        </div>
        <p className="muted">
          {scan.mode === 'site' ? `${scan.progress.done} of ${scan.progress.total} pages checked` : 'Opening the page in a real browser and running over 90 checks'}
          {scan.progress.current && (
            <>
              <br />
              <span className="small">{scan.progress.current}</span>
            </>
          )}
        </p>
      </div>
    );
  }

  if (scan.status === 'failed') {
    return (
      <div className="wrap state">
        <p className="eyebrow-url">{hostOf(scan.url)}</p>
        <h1>The scan could not finish</h1>
        <p>{scan.error}</p>
        <Link to="/" className="btn">
          Try another address
        </Link>
      </div>
    );
  }

  const score = scan.score ?? 0;
  const counts = page?.counts ?? scan.counts!;
  const toggleSeverity = (k: Impact) =>
    setSeverities((prev) => {
      const next = new Set(prev);
      if (next.has(k) && next.size > 1) next.delete(k);
      else next.add(k);
      return next;
    });
  const selectRule = (rule: string) => {
    setActiveRule((cur) => (cur === rule ? null : rule));
    setActiveNode(null);
  };
  const badgeMd = `![accessibility score](${api.badgeUrl(scan.url)})`;

  async function rescan() {
    const { id: next } = await api.createScan(scan!.url, scan!.mode, scan!.maxPages);
    navigate(`/scans/${next}`);
  }
  async function remove() {
    if (!confirm('Delete this scan and its screenshots?')) return;
    await api.deleteScan(scan!.id);
    navigate('/');
  }

  return (
    <div className="result">
      <section className="result-head wrap" aria-labelledby="result-title">
        <div className="score-block">
          <p className={`score-num tone-${scoreTone(score)}`} aria-hidden="true">
            {score}
          </p>
          <div>
            <h1 id="result-title">
              <span className="visually-hidden">Accessibility score {score} out of 100 for </span>
              {hostOf(scan.url)}
            </h1>
            <p className="muted">
              Grade {grade(score)} · {scan.pages.length} {scan.pages.length === 1 ? 'page' : 'pages'} · scanned {timeAgo(scan.finishedAt ?? scan.createdAt)}
            </p>
            <div className="meter" aria-hidden="true">
              <div className={`tone-bg-${scoreTone(score)}`} style={{ width: `${score}%` }} />
            </div>
            <ScoreExplainer />
          </div>
        </div>

        <div className="head-side">
          {scan.diff && (
            <p className="diff">
              {scan.diff.previousScore !== undefined && (
                <>
                  <strong>
                    {score - scan.diff.previousScore >= 0 ? '+' : ''}
                    {score - scan.diff.previousScore}
                  </strong>{' '}
                  since the <Link to={`/scans/${scan.diff.previousId}`}>previous scan</Link>.{' '}
                </>
              )}
              {scan.diff.newRules.length > 0 && <span className="c-critical">{scan.diff.newRules.length} new problem type(s). </span>}
              {scan.diff.fixedRules.length > 0 && <span className="c-good">{scan.diff.fixedRules.length} fixed. </span>}
            </p>
          )}
          <Sparkline points={history} currentId={scan.id} />
          <div className="actions">
            <a className="btn btn-primary" href={api.reportUrl(scan.id)}>
              Download PDF report
            </a>
            <button type="button" className="btn" onClick={rescan}>
              Scan again
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                navigator.clipboard?.writeText(badgeMd);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? 'Badge copied' : 'Copy README badge'}
            </button>
            <button type="button" className="btn btn-quiet" onClick={remove}>
              Delete
            </button>
          </div>
        </div>
      </section>

      {scan.pages.length > 1 && (
        <nav className="wrap page-tabs" aria-label="Scanned pages">
          {scan.pages.map((p, i) => (
            <button
              key={p.url}
              type="button"
              aria-current={i === pageIndex ? 'page' : undefined}
              onClick={() => {
                setPageIndex(i);
                setActiveRule(null);
              }}
            >
              <span className={`score-chip tone-${p.error ? 'none' : scoreTone(p.score)}`}>{p.error ? '–' : p.score}</span>
              <span className="tab-path">{new URL(p.url).pathname}</span>
            </button>
          ))}
        </nav>
      )}

      {page?.error ? (
        <p className="wrap state">This page could not be scanned: {page.error}</p>
      ) : (
        page && (
          <div className="wrap workbench">
            <section className="issues-col" aria-labelledby="issues-title">
              <div className="issues-top">
                <h2 id="issues-title">
                  {page.issues.length} problem {page.issues.length === 1 ? 'type' : 'types'}
                  <span className="muted small"> · {page.passes} rules passed</span>
                </h2>
                <div className="filters" role="group" aria-label="Filter by severity">
                  {IMPACTS.map((k) => (
                    <button key={k} type="button" className={`filter f-${k}`} aria-pressed={severities.has(k)} onClick={() => toggleSeverity(k)}>
                      {IMPACT_LABEL[k]} <span>{counts[k]}</span>
                    </button>
                  ))}
                </div>
                <div className="filters" role="group" aria-label="Filter by check type">
                  {(
                    [
                      ['all', 'All checks'],
                      ['axe', 'WCAG'],
                      ['israel', 'Hebrew & Israel'],
                    ] as [SourceFilter, string][]
                  ).map(([v, label]) => (
                    <button key={v} type="button" className="filter" aria-pressed={source === v} onClick={() => setSource(v)}>
                      {label}
                    </button>
                  ))}
                  {(thirdPartyCount > 0 || hideThirdParty) && (
                    <button type="button" className="filter" aria-pressed={hideThirdParty} onClick={() => setHideThirdParty((v) => !v)}>
                      Hide third-party <span>{thirdPartyCount}</span>
                    </button>
                  )}
                </div>
              </div>
              <IssueList
                issues={issues}
                activeRule={activeRule}
                activeNode={activeNode}
                onToggle={selectRule}
                onNode={(rule, i) => {
                  setActiveRule(rule);
                  setActiveNode(i);
                }}
              />
            </section>
            <section className="shot-col" aria-label="Page screenshot with problems outlined">
              <ScreenshotView page={page} issues={issues} activeRule={activeRule} activeNode={activeNode} onSelect={selectRule} />
              <p className="small muted shot-note">
                <a href={page.url} target="_blank" rel="noreferrer">
                  {page.url}
                </a>
              </p>
            </section>
          </div>
        )
      )}
    </div>
  );
}
