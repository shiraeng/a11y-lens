import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, hostOf, scoreTone } from '../api';
import { Ltr } from '../components/Ltr';
import { IssueList } from '../components/IssueList';
import { ScreenshotView } from '../components/ScreenshotView';
import { useImpactLabel } from '../components/Severity';
import { useI18n } from '../i18n/I18nProvider';
import { ScanSkeleton } from '../components/ScanSkeleton';
import { ScoreExplainer } from '../components/ScoreExplainer';
import { ScoreRing } from '../components/ScoreRing';
import { Sparkline } from '../components/Sparkline';
import { downloadText, exportFileName, toCsv, toJson } from '../export';
import { SimulationFilters, ViewAs } from '../components/ViewAs';
import type { SimMode } from '../simulations';
import { IMPACTS, type Impact, type ScanDetail } from '../types';

type SourceFilter = 'all' | 'axe' | 'israel';

function grade(score: number) {
  return score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
}

export default function ScanPage() {
  const { id = '' } = useParams();
  const { t, tn, lang, ago } = useI18n();
  const impactLabel = useImpactLabel();
  const navigate = useNavigate();
  // The polling loop reads the language through a ref, so switching language does not restart it.
  const langRef = useRef(lang);
  langRef.current = lang;
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ id: string; createdAt: string; score: number }[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [severities, setSeverities] = useState<Set<Impact>>(new Set(IMPACTS));
  const [source, setSource] = useState<SourceFilter>('all');
  const [hideThirdParty, setHideThirdParty] = useState(false);
  const [activeRule, setActiveRule] = useState<string | null>(null);
  const [activeNode, setActiveNode] = useState<number | null>(null);
  const [hoverRule, setHoverRule] = useState<string | null>(null);
  const [simulation, setSimulation] = useState<SimMode>('normal');
  const [copied, setCopied] = useState(false);
  const [exported, setExported] = useState('');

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
        const s = await api.getScan(id, langRef.current);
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

  // The server translates the fix texts, so fetch the finished scan again when the language changes.
  const doneId = scan?.status === 'done' ? scan.id : null;
  useEffect(() => {
    if (!doneId) return;
    let stale = false;
    api.getScan(doneId, lang).then((s) => !stale && setScan(s)).catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [lang, doneId]);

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
        <h1>{t('scan.notFound')}</h1>
        <p>{error}</p>
        <Link to="/" className="btn">
          {t('app.newScan')}
        </Link>
      </div>
    );
  }
  if (!scan) return <div className="wrap state muted">{t('scan.loading')}</div>;

  if (scan.status === 'queued' || scan.status === 'running') {
    const pct = Math.round((scan.progress.done / Math.max(1, scan.progress.total)) * 100);
    return (
      <div className="wrap state state-running" aria-live="polite">
        <div>
        <p className="eyebrow-url">
          <Ltr>{hostOf(scan.url)}</Ltr>
        </p>
        <h1>{scan.status === 'queued' ? t('scan.queued') : t('scan.running')}</h1>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t('scan.progressLabel')}>
          <div style={{ width: `${Math.max(4, pct)}%` }} />
        </div>
        <p className="muted">
          {scan.mode === 'site' ? t('scan.progressSite', { done: scan.progress.done, total: scan.progress.total }) : t('scan.progressPage')}
          {scan.progress.current && (
            <>
              <br />
              <span className="small" dir="ltr">
                {scan.progress.current}
              </span>
            </>
          )}
        </p>
        </div>
        <ScanSkeleton />
      </div>
    );
  }

  if (scan.status === 'failed') {
    return (
      <div className="wrap state">
        <p className="eyebrow-url">
          <Ltr>{hostOf(scan.url)}</Ltr>
        </p>
        <h1>{t('scan.failed')}</h1>
        <p>{scan.error}</p>
        <Link to="/" className="btn">
          {t('scan.tryAnother')}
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

  function exportAs(kind: 'json' | 'csv') {
    const name = exportFileName(scan!, kind);
    downloadText(name, kind === 'json' ? toJson(scan!) : toCsv(scan!), kind === 'json' ? 'application/json' : 'text/csv');
    setExported(t('action.exported', { name }));
  }
  async function rescan() {
    const { id: next } = await api.createScan(scan!.url, scan!.mode, scan!.maxPages);
    navigate(`/scans/${next}`);
  }
  async function remove() {
    if (!confirm(t('action.confirmDelete'))) return;
    await api.deleteScan(scan!.id);
    navigate('/');
  }

  return (
    <div className="result">
      <section className="result-head wrap" aria-labelledby="result-title">
        <div className="score-block">
          <ScoreRing score={score} grade={grade(score)} />
          <div>
            <h1 id="result-title">
              <span className="visually-hidden">{t('result.scoreFor', { score })}</span>
              <Ltr>{hostOf(scan.url)}</Ltr>
            </h1>
            <p className="muted">
              {t('result.grade', { grade: grade(score) })} · {tn('result.pages', scan.pages.length)} ·{' '}
              {t('result.scanned', { when: ago(scan.finishedAt ?? scan.createdAt) })}
            </p>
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
                  {t('diff.since')} <Link to={`/scans/${scan.diff.previousId}`}>{t('diff.previous')}</Link>.{' '}
                </>
              )}
              {scan.diff.newRules.length > 0 && <span className="c-critical">{tn('diff.new', scan.diff.newRules.length)} </span>}
              {scan.diff.fixedRules.length > 0 && <span className="c-good">{tn('diff.fixed', scan.diff.fixedRules.length)} </span>}
            </p>
          )}
          <Sparkline points={history} currentId={scan.id} />
          <div className="actions">
            <a className="btn btn-primary" href={api.reportUrl(scan.id)}>
              {t('action.pdf')}
            </a>
            <button type="button" className="btn" onClick={rescan}>
              {t('action.rescan')}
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
              {copied ? t('action.badgeCopied') : t('action.badge')}
            </button>
            <button type="button" className="btn" onClick={() => exportAs('json')}>
              {t('action.exportJson')}
            </button>
            <button type="button" className="btn" onClick={() => exportAs('csv')}>
              {t('action.exportCsv')}
            </button>
            <button type="button" className="btn btn-quiet" onClick={remove}>
              {t('action.delete')}
            </button>
          </div>
          <p className="visually-hidden" role="status">
            {exported}
          </p>
        </div>
      </section>

      {scan.pages.length > 1 && (
        <nav className="wrap page-tabs" aria-label={t('result.pagesNav')}>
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
              <span className="tab-path" dir="ltr">
                {new URL(p.url).pathname}
              </span>
            </button>
          ))}
        </nav>
      )}

      {page?.error ? (
        <p className="wrap state">{t('result.pageError', { error: page.error })}</p>
      ) : (
        page && (
          <div className="wrap workbench">
            <section className="issues-col" aria-labelledby="issues-title">
              <div className="issues-top">
                <h2 id="issues-title">
                  {tn('issues.count', page.issues.length)}
                  <span className="muted small"> · {t('issues.passed', { n: page.passes })}</span>
                </h2>
                <div className="filters" role="group" aria-label={t('filter.severity')}>
                  {IMPACTS.map((k) => (
                    <button key={k} type="button" className={`filter f-${k}`} aria-pressed={severities.has(k)} onClick={() => toggleSeverity(k)}>
                      {impactLabel(k)} <span>{counts[k]}</span>
                    </button>
                  ))}
                </div>
                <div className="filters" role="group" aria-label={t('filter.source')}>
                  {(
                    [
                      ['all', t('filter.all')],
                      ['axe', t('filter.wcag')],
                      ['israel', t('filter.israel')],
                    ] as [SourceFilter, string][]
                  ).map(([v, label]) => (
                    <button key={v} type="button" className="filter" aria-pressed={source === v} onClick={() => setSource(v)}>
                      {label}
                    </button>
                  ))}
                  {(thirdPartyCount > 0 || hideThirdParty) && (
                    <button type="button" className="filter" aria-pressed={hideThirdParty} onClick={() => setHideThirdParty((v) => !v)}>
                      {t('filter.hideThirdParty')} <span>{thirdPartyCount}</span>
                    </button>
                  )}
                </div>
              </div>
              <IssueList
                issues={issues}
                pageHasIssues={page.issues.length > 0}
                onResetFilters={() => {
                  setSeverities(new Set(IMPACTS));
                  setSource('all');
                  setHideThirdParty(false);
                }}
                onHover={setHoverRule}
                activeRule={activeRule}
                activeNode={activeNode}
                onToggle={selectRule}
                onNode={(rule, i) => {
                  setActiveRule(rule);
                  setActiveNode(i);
                }}
              />
            </section>
            <section className="shot-col" aria-label={t('shot.label')}>
              <SimulationFilters />
              <ViewAs value={simulation} onChange={setSimulation} />
              <ScreenshotView
                page={page}
                issues={issues}
                activeRule={activeRule}
                activeNode={activeNode}
                hoverRule={hoverRule}
                simulation={simulation}
                onSelect={selectRule}
              />
              <p className="small muted shot-note">
                <a href={page.url} target="_blank" rel="noreferrer" dir="ltr">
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
