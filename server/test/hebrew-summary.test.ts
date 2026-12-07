import { describe, expect, it } from 'vitest';
import { hebrewSummary } from '../src/scanner.js';

describe('hebrewSummary', () => {
  it('puts every check message on its own indented line', () => {
    const text = hebrewSummary({ all: [], none: [], any: [{ message: 'א' }, { message: 'ב' }] });
    expect(text).toBe('תקנו את אחד מהבאים:\n  א\n  ב');
  });

  it('lists the "all" checks before the "any" checks', () => {
    const text = hebrewSummary({ all: [{ message: 'ג' }], none: [{ message: 'ד' }], any: [{ message: 'ה' }] });
    expect(text).toBe('תקנו את כל הבאים:\n  ג\n  ד\ntקנו את אחד מהבאים:\n  ה'.replace('tקנו', 'תקנו'));
  });

  it('is empty when there is nothing to report', () => {
    expect(hebrewSummary({ all: [], none: [], any: [] })).toBe('');
  });
});
