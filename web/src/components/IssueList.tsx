import { useEffect, useRef } from 'react';
import type { Issue } from '../types';
import { SeverityTag } from './Severity';

interface Props {
  issues: Issue[];
  activeRule: string | null;
  activeNode: number | null;
  onToggle: (ruleId: string) => void;
  onNode: (ruleId: string, index: number) => void;
}

export function IssueList({ issues, activeRule, activeNode, onToggle, onNode }: Props) {
  const listRef = useRef<HTMLOListElement>(null);

  // When an outline on the screenshot is clicked, bring its issue into view.
  useEffect(() => {
    if (!activeRule) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-rule="${CSS.escape(activeRule)}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeRule]);

  if (issues.length === 0) {
    return <p className="empty">Nothing matches these filters. Automated checks passed – now try the page with a keyboard and a screen reader.</p>;
  }

  return (
    <ol className="issues" ref={listRef}>
      {issues.map((issue) => {
        const open = activeRule === issue.ruleId;
        const panelId = `panel-${issue.ruleId}`;
        return (
          <li key={issue.ruleId} className={`issue i-${issue.impact}${open ? ' open' : ''}`} data-rule={issue.ruleId}>
            <h3>
              <button type="button" className="issue-head" aria-expanded={open} aria-controls={panelId} onClick={() => onToggle(issue.ruleId)}>
                <SeverityTag impact={issue.impact} />
                <span className="issue-title">{issue.title}</span>
                <span className="issue-count" aria-label={`${issue.nodes.length} elements`}>
                  {issue.nodes.length}
                </span>
              </button>
            </h3>
            {open && (
              <div id={panelId} className="issue-body">
                <p>{issue.description}</p>
                {issue.fix && (
                  <div className="fix">
                    <strong>How to fix</strong>
                    <p>{issue.fix}</p>
                  </div>
                )}
                <p className="meta small">
                  <code>{issue.ruleId}</code>
                  {issue.source === 'israel' && <span className="tag-il">Hebrew / Israel check</span>}
                  {issue.wcag.length > 0 && <span>WCAG {issue.wcag.join(', ')}</span>}
                  {issue.helpUrl && (
                    <a href={issue.helpUrl} target="_blank" rel="noreferrer">
                      Rule documentation
                    </a>
                  )}
                </p>
                <ul className="nodes">
                  {issue.nodes.map((node, i) => (
                    <li key={i} className={activeNode === i ? 'current' : undefined}>
                      <div className="node-top">
                        <span className="selector-wrap">
                          <code className="selector">{node.target}</code>
                          {node.isThirdParty && <span className="tag-3p">Third-party: {node.thirdPartyName}</span>}
                        </span>
                        {node.box ? (
                          <button type="button" className="link-btn small" onClick={() => onNode(issue.ruleId, i)} aria-pressed={activeNode === i}>
                            Show on page
                          </button>
                        ) : (
                          <span className="muted small">Not visible</span>
                        )}
                      </div>
                      <pre className="html">{node.html}</pre>
                      {node.failureSummary && <p className="small muted">{node.failureSummary.split('\n').slice(0, 2).join(' ')}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
