import { useEffect, useRef } from 'react';
import type { Issue } from '../types';
import { useI18n } from '../i18n/I18nProvider';
import { SeverityTag } from './Severity';

interface Props {
  issues: Issue[];
  /** False when the page has no problems at all (as opposed to filters hiding them) */
  pageHasIssues: boolean;
  onResetFilters: () => void;
  /** Called with a rule id while its card is hovered or focused, and null afterwards */
  onHover: (ruleId: string | null) => void;
  activeRule: string | null;
  activeNode: number | null;
  onToggle: (ruleId: string) => void;
  onNode: (ruleId: string, index: number) => void;
}

/**
 * The server wraps code snippets in Hebrew fix texts in left-to-right isolate
 * marks (U+2066 … U+2069). Render those as inline <code>, so they stay in one
 * piece and are visibly code.
 */
function FixText({ text }: { text: string }) {
  const parts = text.split(/\u2066([^\u2069]*)\u2069/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <code key={i} className="fix-code" dir="ltr">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function IssueList({ issues, pageHasIssues, onResetFilters, onHover, activeRule, activeNode, onToggle, onNode }: Props) {
  const { t } = useI18n();
  const listRef = useRef<HTMLOListElement>(null);

  // When an outline on the screenshot is clicked, bring its issue into view.
  useEffect(() => {
    if (!activeRule) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-rule="${CSS.escape(activeRule)}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeRule]);

  if (issues.length === 0) {
    if (!pageHasIssues) {
      return (
        <div className="all-clear">
          <svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">
            <circle className="ac-ring" cx="40" cy="40" r="36" />
            <path className="ac-check" d="M24 41l11 11 21-24" />
          </svg>
          <h3>{t('empty.title')}</h3>
          <p>{t('empty.body')}</p>
          <ul>
            <li>{t('empty.tip1')}</li>
            <li>{t('empty.tip2')}</li>
            <li>{t('empty.tip3')}</li>
          </ul>
        </div>
      );
    }
    return (
      <div className="empty no-match">
        <p>{t('issues.noMatch')}</p>
        <button type="button" className="btn" onClick={onResetFilters}>
          {t('filter.reset')}
        </button>
      </div>
    );
  }

  return (
    <ol className="issues" ref={listRef}>
      {issues.map((issue) => {
        const open = activeRule === issue.ruleId;
        const panelId = `panel-${issue.ruleId}`;
        return (
          <li key={issue.ruleId} className={`issue i-${issue.impact}${open ? ' open' : ''}`} data-rule={issue.ruleId}>
            <h3>
              <button
                type="button"
                className="issue-head"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => onToggle(issue.ruleId)}
                onMouseEnter={() => onHover(issue.ruleId)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(issue.ruleId)}
                onBlur={() => onHover(null)}
              >
                <SeverityTag impact={issue.impact} />
                <span className="issue-title">{issue.title}</span>
                <span className="issue-count" aria-label={t('issue.elements', { n: issue.nodes.length })}>
                  {issue.nodes.length}
                </span>
                <svg className="chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                  <path d="M4 1.5l5 4.5-5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </h3>
            {/* Always rendered so it can animate open and closed; `inert` keeps the closed panel out of tab order and the accessibility tree. */}
            <div className="issue-panel">
              <div id={panelId} className="issue-panel-inner" inert={!open}>
                <div className="issue-body">
                <p>{issue.description}</p>
                {issue.fix && (
                  <div className="fix">
                    <strong>{t('issue.howToFix')}</strong>
                    <p>
                      <FixText text={issue.fix} />
                    </p>
                  </div>
                )}
                <p className="meta small">
                  <code dir="ltr">{issue.ruleId}</code>
                  {issue.source === 'israel' && <span className="tag-il">{t('issue.israelTag')}</span>}
                  {issue.wcag.length > 0 && <span>{t('issue.wcag', { list: issue.wcag.join(', ') })}</span>}
                  {issue.helpUrl && (
                    <a href={issue.helpUrl} target="_blank" rel="noreferrer">
                      {t('issue.docs')}
                    </a>
                  )}
                </p>
                <ul className="nodes">
                  {issue.nodes.map((node, i) => (
                    <li key={i} className={activeNode === i ? 'current' : undefined}>
                      <div className="node-top">
                        <span className="selector-wrap">
                          <code className="selector" dir="ltr">
                            {node.target}
                          </code>
                          {node.isThirdParty && <span className="tag-3p">{t('issue.thirdParty', { name: node.thirdPartyName ?? '' })}</span>}
                        </span>
                        {node.box ? (
                          <button type="button" className="link-btn small" onClick={() => onNode(issue.ruleId, i)} aria-pressed={activeNode === i}>
                            {t('issue.show')}
                          </button>
                        ) : (
                          <span className="muted small">{t('issue.notVisible')}</span>
                        )}
                      </div>
                      <pre className="html">{node.html}</pre>
                      {node.failureSummary && <p className="small muted">{node.failureSummary.split('\n').slice(0, 2).join(' ')}</p>}
                    </li>
                  ))}
                </ul>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
