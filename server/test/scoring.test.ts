import { describe, expect, it } from 'vitest';
import { averageScore, countByImpact, effectiveNodeCount, grade, scoreIssues, THIRD_PARTY_WEIGHT } from '../src/scoring.js';
import type { Impact, Issue } from '../src/types.js';

const issue = (impact: Impact, nodes = 1, thirdParty = 0): Issue => ({
  ruleId: `rule-${impact}-${nodes}`,
  source: 'axe',
  impact,
  title: '',
  description: '',
  wcag: [],
  nodes: Array.from({ length: nodes }, (_, i) => ({ target: 'x', html: '<x>', isThirdParty: i < thirdParty })),
});

const penaltyOf = (score: number) => -60 * Math.log(score / 100);

describe('scoreIssues', () => {
  it('gives a clean page 100', () => expect(scoreIssues([])).toBe(100));

  it('punishes critical issues more than minor ones', () => {
    expect(scoreIssues([issue('critical')])).toBeLessThan(scoreIssues([issue('minor')]));
  });

  it('grows with affected elements, but sub-linearly', () => {
    const one = 100 - scoreIssues([issue('serious', 1)]);
    const many = 100 - scoreIssues([issue('serious', 32)]);
    expect(many).toBeGreaterThan(one);
    expect(many).toBeLessThan(one * 32);
  });

  it('never goes below zero', () => {
    expect(scoreIssues(Array.from({ length: 200 }, () => issue('critical', 50)))).toBeGreaterThanOrEqual(0);
  });
});

describe('third-party weighting', () => {
  it('counts third-party elements at 30%', () => {
    expect(THIRD_PARTY_WEIGHT).toBe(0.3);
    expect(effectiveNodeCount(issue('serious', 10, 10))).toBeCloseTo(3);
    expect(effectiveNodeCount(issue('serious', 10, 4))).toBeCloseTo(6 + 1.2);
  });

  it('charges a rule that only affects one third-party element 30% of the normal cost', () => {
    const own = 100 - scoreIssues([issue('critical', 1, 0)]);
    const third = 100 - scoreIssues([issue('critical', 1, 1)]);
    expect(third).toBeLessThan(own);
    // Compare penalties instead of rounded scores, which are too coarse here.
    const ratio = penaltyOf(scoreIssues([issue('critical', 1, 1)]) || 1) / penaltyOf(scoreIssues([issue('critical', 1, 0)]));
    expect(ratio).toBeGreaterThan(0.2);
    expect(ratio).toBeLessThan(0.4);
  });

  it('scores a page with only third-party problems higher than the same problems on the site itself', () => {
    expect(scoreIssues([issue('serious', 5, 5), issue('critical', 3, 3)])).toBeGreaterThan(scoreIssues([issue('serious', 5), issue('critical', 3)]));
  });

  it('lies between all-own and all-third-party for mixed rules', () => {
    const allOwn = scoreIssues([issue('serious', 8, 0)]);
    const mixed = scoreIssues([issue('serious', 8, 4)]);
    const allThird = scoreIssues([issue('serious', 8, 8)]);
    expect(mixed).toBeGreaterThan(allOwn);
    expect(mixed).toBeLessThan(allThird);
  });

  it('is continuous around one effective element', () => {
    // 3 third-party nodes = 0.9 effective; 4 = 1.2 effective. The score must not jump upward as nodes are added.
    const a = scoreIssues([issue('serious', 3, 3)]);
    const b = scoreIssues([issue('serious', 4, 4)]);
    expect(b).toBeLessThanOrEqual(a);
  });
});

describe('helpers', () => {
  it('counts rules by impact', () => {
    expect(countByImpact([issue('critical'), issue('critical'), issue('minor')])).toEqual({ critical: 2, serious: 0, moderate: 0, minor: 1 });
  });
  it('averages page scores', () => {
    expect(averageScore([100, 50])).toBe(75);
    expect(averageScore([])).toBeUndefined();
  });
  it('grades scores', () => {
    expect(grade(95)).toBe('A');
    expect(grade(10)).toBe('F');
  });
});
