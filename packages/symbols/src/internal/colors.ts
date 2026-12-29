import type { ChartColors } from "../types.js";

/** Annex 4 of ICAO has dark blue or magenta for aeronautical data, and black for aerodromes. */
export const CHART_COLORS: ChartColors = {
  lines: "#28337f",
  aerodrome: "#1f1f1f",
  classA: "#93494b",
  halo: "#ffffff",
};

/** The colors of the caller, without those that are `undefined`. */
export const colorsOf = (changed: Partial<ChartColors> = {}): ChartColors => ({
  lines: changed.lines ?? CHART_COLORS.lines,
  aerodrome: changed.aerodrome ?? CHART_COLORS.aerodrome,
  classA: changed.classA ?? CHART_COLORS.classA,
  halo: changed.halo ?? CHART_COLORS.halo,
});
