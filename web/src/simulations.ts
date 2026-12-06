/**
 * Vision simulations applied to the page screenshot.
 *
 * Color-blindness uses the matrices of Machado, Oliveira & Fernandes (2009,
 * "A Physiologically-based Model for Simulation of Color Vision Deficiency"),
 * at full severity. They work on linear RGB, which is what SVG filters use by
 * default (color-interpolation-filters="linearRGB"). The values are copied from
 * the authors' table: https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html
 * Achromatopsia uses the
 * Rec. 709 luminance weights. Blur stands in for low vision.
 */

export type SimMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia' | 'blur';

export const SIM_MODES: readonly SimMode[] = ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia', 'blur'];

export type Matrix3 = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];

export const MATRICES: Record<'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia', Matrix3> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

/** Blur radius, in displayed pixels. */
export const BLUR_STD_DEVIATION = 3;

/** The 20 numbers an SVG <feColorMatrix type="matrix"> expects: a 4×5 matrix, with alpha left alone. */
export function toFeColorMatrixValues(m: Matrix3): string {
  const rows = [...m.map((row) => [...row, 0, 0]), [0, 0, 0, 1, 0]];
  return rows.map((row) => row.join(' ')).join(' ');
}

/** Applies a matrix to a linear-RGB color. */
export function applyMatrix(m: Matrix3, rgb: readonly [number, number, number]): [number, number, number] {
  const [r, g, b] = rgb;
  return m.map((row) => row[0] * r + row[1] * g + row[2] * b) as [number, number, number];
}

export const filterId = (mode: Exclude<SimMode, 'normal'>) => `a11y-sim-${mode}`;

/** Value for the CSS `filter` property, or undefined for normal vision. */
export function cssFilter(mode: SimMode): string | undefined {
  return mode === 'normal' ? undefined : `url(#${filterId(mode)})`;
}
