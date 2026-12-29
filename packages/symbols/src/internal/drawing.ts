/** What symbols are made of, on a grid of 32 by 32 unless said otherwise. */

/** Lines and areas, each as the data of an SVG path. */
export interface Drawing {
  readonly lines?: string;
  readonly filled?: string;
  /** Finer lines. */
  readonly thin?: string;
}

/** The width and the height of the grid. */
export const GRID = 32;
/** The middle of the grid. */
export const MIDDLE = 16;

const DIGITS = 100;
export const rounded = (value: number): number => Math.round(value * DIGITS) / DIGITS;

export const ring = (radius: number, x = MIDDLE, y = MIDDLE): string =>
  `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0Z`;

/** The point `radius` from the middle, `degrees` clockwise from the right, as SVG turns. */
export function polar(radius: number, degrees: number): readonly [x: number, y: number] {
  const angle = (degrees * Math.PI) / 180;
  return [MIDDLE + radius * Math.cos(angle), MIDDLE + radius * Math.sin(angle)];
}

export const polygon = (points: readonly (readonly [number, number])[]): string =>
  `M${points.map(([x, y]) => `${rounded(x)} ${rounded(y)}`).join("L")}Z`;

/** All `drawings` as one. */
export const joined = (...drawings: readonly Drawing[]): Drawing => ({
  lines: drawings.map(({ lines = "" }) => lines).join(""),
  filled: drawings.map(({ filled = "" }) => filled).join(""),
  thin: drawings.map(({ thin = "" }) => thin).join(""),
});
