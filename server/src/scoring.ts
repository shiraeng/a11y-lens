import { emptyCounts, type ImpactCounts, type Impact, type Issue, IMPACTS } from './types.js';

/** How much one failing rule costs, by severity. */
export const IMPACT_WEIGHT: Record<Impact, number> = {
  critical: 10,
  serious: 6,
  moderate: 3,
  minor: 1,
};

/**
 * Elements that belong to third-party widgets (maps, chat, cookie banners,
 * embeds) count for this fraction of an element the site owner controls:
 * the owner usually cannot fix them.
 */
export const THIRD_PARTY_WEIGHT = 0.3;

/** Number of affected elements, with third-party ones discounted. */
export function effectiveNodeCount(issue: Issue): number {
  return issue.nodes.reduce((sum, node) => sum + (node.isThirdParty ? THIRD_PARTY_WEIGHT : 1), 0);
}

/**
 * Scores a page from 0 to 100.
 *
 * Each failing rule costs its severity weight, growing logarithmically with
 * the number of affected elements (50 unlabeled icons are worse than one,
 * but not 50 times worse). Third-party elements count at THIRD_PARTY_WEIGHT,
 * so a rule that only affects third-party widgets costs a fraction of the
 * normal amount. The total penalty is mapped through an exponential curve,
 * so the score never goes negative and the first problems hurt the most.
 */
export function scoreIssues(issues: Issue[]): number {
  const penalty = issues.reduce((sum, issue) => {
    const n = effectiveNodeCount(issue);
    if (n <= 0) return sum;
    // Below one effective element the cost shrinks proportionally; above it grows logarithmically.
    const scale = n < 1 ? n : 1 + Math.log2(n);
    return sum + IMPACT_WEIGHT[issue.impact] * scale;
  }, 0);
  return Math.round(100 * Math.exp(-penalty / 60));
}

/** Counts failing rules (not elements) by severity. */
export function countByImpact(issues: Issue[]): ImpactCounts {
  const counts = emptyCounts();
  for (const issue of issues) counts[issue.impact] += 1;
  return counts;
}

export function sumCounts(all: ImpactCounts[]): ImpactCounts {
  const total = emptyCounts();
  for (const c of all) for (const k of IMPACTS) total[k] += c[k];
  return total;
}

/** Site score: average of the page scores, rounded. */
export function averageScore(scores: number[]): number | undefined {
  if (scores.length === 0) return undefined;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

export function grade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}
