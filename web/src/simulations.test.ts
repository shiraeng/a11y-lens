import { describe, expect, it } from 'vitest';
import { en } from './i18n/en';
import { he } from './i18n/he';
import { applyMatrix, cssFilter, filterId, MATRICES, SIM_MODES, toFeColorMatrixValues } from './simulations';

describe('simulation matrices', () => {
  it('keep white white: every row of a color-blindness matrix sums to 1', () => {
    for (const [name, m] of Object.entries(MATRICES)) {
      for (const row of m) expect(row[0] + row[1] + row[2], name).toBeCloseTo(1, 4);
    }
  });

  it('achromatopsia gives equal R, G and B for any color', () => {
    const [r, g, b] = applyMatrix(MATRICES.achromatopsia, [0.8, 0.2, 0.5]);
    expect(r).toBeCloseTo(g, 10);
    expect(g).toBeCloseTo(b, 10);
  });

  const det = (m: (typeof MATRICES)['protanopia']) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

  it('protanopia and deuteranopia are rank 2: two colors that differ only along the missing cone collapse into one', () => {
    // A dichromat has two working cone types, so one dimension of color is lost and the determinant is 0.
    expect(Math.abs(det(MATRICES.protanopia))).toBeLessThan(1e-5);
    expect(Math.abs(det(MATRICES.deuteranopia))).toBeLessThan(1e-5);
  });

  it('protanopia darkens pure red heavily, while deuteranopia keeps it brighter', () => {
    expect(applyMatrix(MATRICES.protanopia, [1, 0, 0])[0]).toBeLessThan(0.2);
    expect(applyMatrix(MATRICES.deuteranopia, [1, 0, 0])[0]).toBeGreaterThan(0.3);
  });

  it('tritanopia leaves red reddish but changes blue a lot', () => {
    const red = applyMatrix(MATRICES.tritanopia, [1, 0, 0]);
    expect(Math.abs(red[1])).toBeLessThan(0.1);
    expect(Math.abs(red[2])).toBeLessThan(0.1);
    expect(applyMatrix(MATRICES.tritanopia, [0, 0, 1])[2]).toBeLessThan(0.5);
  });
});

describe('SVG output', () => {
  it('produces the 20 numbers of a 4×5 matrix with alpha untouched', () => {
    const values = toFeColorMatrixValues(MATRICES.protanopia).split(' ');
    expect(values).toHaveLength(20);
    expect(values.every((v) => Number.isFinite(Number(v)))).toBe(true);
    expect(values.slice(15)).toEqual(['0', '0', '0', '1', '0']);
  });

  it('gives no filter for normal vision and a url() reference for the others', () => {
    expect(cssFilter('normal')).toBeUndefined();
    expect(cssFilter('protanopia')).toBe(`url(#${filterId('protanopia')})`);
    expect(cssFilter('blur')).toBe('url(#a11y-sim-blur)');
  });
});

describe('texts', () => {
  it('every mode has a name and an explanation in both languages', () => {
    for (const mode of SIM_MODES) {
      for (const dict of [en, he] as Record<string, string>[]) {
        expect(dict[`view.${mode}`], mode).toBeTruthy();
        expect(dict[`view.${mode}.desc`], mode).toBeTruthy();
      }
    }
  });
});
