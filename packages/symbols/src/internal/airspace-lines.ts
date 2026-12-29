/** The lines of airspaces, 111 to 117, 126 and 128 of Annex 4 of ICAO. */
import type { ChartStyle } from "../types.js";

export type Line = Pick<ChartStyle, "width" | "dashes" | "edge" | "edgeWidth" | "edgeOpacity">;

const line = (width: number, dashes: readonly number[] = []): Line => ({
  width,
  dashes,
  edge: "line",
  edgeWidth: 0,
  edgeOpacity: 1,
});

export const SOLID: Line = line(1.5);
const TICKS: Line = { ...line(2.5), edge: "ticks", edgeWidth: 6 };
const CONTROL_ZONE: Line = line(1.5, [8, 5]);
const ADVISORY: Line = line(2.5, [14, 9]);
const TRAFFIC_ZONE: Line = line(2.5, [2.5, 4.5]);
const RESTRICTED: Line = { ...line(1.5), edge: "hatched", edgeWidth: 8 };
const IDENTIFICATION: Line = { ...line(1.5), edge: "stippled", edgeWidth: 10 };

/** The name of a type, and its line. */
const TYPES: ReadonlyMap<string | undefined, readonly [name: string, Line]> = new Map([
  ["FIR", ["flight information region", TICKS]],
  ["FIR_P", ["part of a flight information region", TICKS]],
  ["UIR", ["upper flight information region", TICKS]],
  ["UIR_P", ["part of an upper flight information region", TICKS]],
  ["CTA", ["control area", SOLID]],
  ["CTA_P", ["part of a control area", SOLID]],
  ["UTA", ["upper control area", SOLID]],
  ["UTA_P", ["part of an upper control area", SOLID]],
  ["OCA", ["oceanic control area", SOLID]],
  ["OCA_P", ["part of an oceanic control area", SOLID]],
  ["TMA", ["terminal control area", SOLID]],
  ["TMA_P", ["part of a terminal control area", SOLID]],
  ["AWY", ["airway", SOLID]],
  ["CTR", ["control zone", CONTROL_ZONE]],
  ["CTR_P", ["part of a control zone", CONTROL_ZONE]],
  ["ADV", ["advisory area", ADVISORY]],
  ["UADV", ["upper advisory area", ADVISORY]],
  ["ATZ", ["aerodrome traffic zone", TRAFFIC_ZONE]],
  ["ATZ_P", ["part of an aerodrome traffic zone", TRAFFIC_ZONE]],
  ["ADIZ", ["air defence identification zone", IDENTIFICATION]],
  ["P", ["prohibited area", RESTRICTED]],
  ["R", ["restricted area", RESTRICTED]],
  ["D", ["danger area", RESTRICTED]],
  ["D_OTHER", ["area with dangerous activities", RESTRICTED]],
  ["TSA", ["temporary segregated area", RESTRICTED]],
  ["TRA", ["temporary reserved area", RESTRICTED]],
  ["CBA", ["cross-border area", RESTRICTED]],
  ["A", ["alert area", RESTRICTED]],
  ["W", ["warning area", RESTRICTED]],
  ["MOA", ["military operations area", RESTRICTED]],
]);

const band = (edgeWidth: number, edgeOpacity: number): Line => ({
  ...line(2.5),
  edge: "band",
  edgeWidth,
  edgeOpacity,
});
const CLASSES: ReadonlyMap<string | undefined, Line> = new Map([
  ["A", band(8, 0.4)],
  ["B", band(8, 0.4)],
  ["C", band(8, 0.4)],
  ["D", band(8, 0.4)],
  ["E", band(14, 0.2)],
  ["F", line(2.5)],
  ["G", TICKS],
]);

export const isRestricted = ({ edge }: Line): boolean => edge === "hatched";

/** The name and the line of an airspace. The class counts where the type has a solid line only. */
export function airspaceLine(
  type: string | undefined,
  classes: readonly string[],
): readonly [name: string, Line] {
  const [name, own] = TYPES.get(type) ?? ["airspace", SOLID];
  const [only] = classes;
  return own === SOLID && classes.length === 1 ? [name, CLASSES.get(only) ?? own] : [name, own];
}
