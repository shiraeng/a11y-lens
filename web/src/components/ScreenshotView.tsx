import { useEffect, useRef } from 'react';
import { api } from '../api';
import { useI18n } from '../i18n/I18nProvider';
import { cssFilter, type SimMode } from '../simulations';
import type { Issue, PageResult } from '../types';

interface Props {
  page: PageResult;
  issues: Issue[];
  activeRule: string | null;
  activeNode: number | null;
  /** Rule whose card is hovered or focused in the list: its outlines light up */
  hoverRule: string | null;
  /** Vision simulation applied to the screenshot image only, never to the outlines */
  simulation: SimMode;
  onSelect: (ruleId: string) => void;
}

/**
 * The full-page screenshot with every failing element outlined in its
 * severity color. Selecting an issue dims the rest and scrolls to it.
 */
export function ScreenshotView({ page, issues, activeRule, activeNode, hoverRule, simulation, onSelect }: Props) {
  const { t } = useI18n();
  const scroller = useRef<HTMLDivElement>(null);
  const W = page.pageWidth ?? 1280;
  const H = page.pageHeight ?? 800;

  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>('.box.focus, .box.on');
    if (el && scroller.current) {
      const top = el.offsetTop - scroller.current.clientHeight / 3;
      scroller.current.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }, [activeRule, activeNode, page.url]);

  if (!page.screenshot) return <div className="shot-empty muted">{t('shot.none')}</div>;

  return (
    <div className="shot" ref={scroller}>
      <div className="shot-canvas" style={{ aspectRatio: `${W} / ${H}` }}>
        <img src={api.screenshotUrl(page.screenshot)} alt={t('shot.alt', { title: page.title })} style={{ filter: cssFilter(simulation) }} />
        {issues.flatMap((issue) =>
          issue.nodes.map((node, i) => {
            if (!node.box) return null;
            const on = activeRule === issue.ruleId;
            const focus = on && activeNode === i;
            const dim = activeRule !== null && !on;
            const hl = hoverRule === issue.ruleId;
            // A box around the whole page (such as the page language) would tint the entire screenshot.
            const wide = node.box.width / W > 0.9 && node.box.height / H > 0.6;
            return (
              // Mouse shortcut only: the issue list is the accessible way to reach the same thing.
              <div
                key={`${issue.ruleId}-${i}`}
                aria-hidden="true"
                title={issue.title}
                className={`box b-${issue.impact}${on ? ' on' : ''}${focus ? ' focus' : ''}${dim ? ' dim' : ''}${hl ? ' hl' : ''}${wide ? ' wide' : ''}`}
                style={{
                  left: `${(node.box.x / W) * 100}%`,
                  top: `${(node.box.y / H) * 100}%`,
                  width: `${(node.box.width / W) * 100}%`,
                  height: `${(node.box.height / H) * 100}%`,
                }}
                onClick={() => onSelect(issue.ruleId)}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}
