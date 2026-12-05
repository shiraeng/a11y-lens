import { describe, expect, it } from 'vitest';
import { averageScore, countByImpact, grade, scoreIssues } from '../src/scoring.js';
import type { Impact, Issue } from '../src/types.js';

const issue = (impact: Impact, nodes = 1): Issue => ({
  ruleId: `rule-${impact}-${nodes}`,
  source: 'axe',
  impact,
  title: '',
  description: '',
  wcag: [],
  nodes: Array.from({ length: nodes }, () => ({ target: 'x', html: '<x>' })),
});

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
