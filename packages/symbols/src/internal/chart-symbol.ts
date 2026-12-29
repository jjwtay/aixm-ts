import type {
  ChartColors,
  ChartFeature,
  ChartRole,
  ChartSymbol,
  ChartSymbolOptions,
} from "../types.js";
import { aerodrome } from "./aerodrome-drawings.js";
import { colorsOf } from "./colors.js";
import { type Drawing, GRID, joined } from "./drawing.js";
import { GROUND } from "./ground-drawings.js";
import { navaid } from "./navaid-drawings.js";
import { obstacle } from "./obstacle-drawings.js";
import { FLY_OVER, point } from "./point-drawings.js";
import { textOf } from "./properties.js";
import { type PathElement, symbolOf } from "./symbol-of.js";
import { holding, LARGE_GRID, localizer, type Turned } from "./turned-drawings.js";

/** What is drawn, and what it says. */
interface Found {
  readonly label: string;
  readonly drawing: Drawing;
  readonly color: "lines" | "aerodrome";
  readonly text?: string;
  readonly anchor?: readonly [number, number];
  readonly grid?: number;
  readonly bearing?: number;
}

const LINE = 2;
const THIN = 1.3;
const HALO = 2.5;

/** Equipment that has a symbol of its own, by the name of its feature. */
const EQUIPMENT: ReadonlyMap<string | undefined, string> = new Map([
  ["VOR", "VOR"],
  ["DME", "DME"],
  ["NDB", "NDB"],
  ["TACAN", "TACAN"],
  ["MarkerBeacon", "MKR"],
  ["DirectionFinder", "DF"],
  ["SDF", "SDF"],
  ["SpecialNavigationStation", "OTHER"],
]);

/** `label` with what the point is for the routes. */
const withRole = (label: string, { reporting, isFlyOver }: ChartRole): string =>
  [
    label,
    reporting === "COMPULSORY" && "compulsory reporting point",
    reporting === "ON_REQUEST" && "reporting point on request",
    isFlyOver && "fly-over",
  ]
    .filter(Boolean)
    .join(", ");

function ofNavaid(type: string | undefined, role: ChartRole): Found {
  const { label, drawing, compulsory } = navaid(type);
  const own = role.reporting === "COMPULSORY" ? (compulsory ?? drawing) : drawing;
  return {
    label: withRole(label, role),
    drawing: role.isFlyOver ? joined(own, FLY_OVER) : own,
    color: "lines",
  };
}

const ofTurned = (turned: Turned | undefined): Found | undefined =>
  turned && { ...turned, color: "lines", grid: LARGE_GRID };

function found(feature: ChartFeature, role: ChartRole): Found | undefined {
  const type = feature["@type"];
  switch (type) {
    case "Navaid":
      return ofNavaid(textOf(feature, "type"), role);
    case "Localizer":
      return ofTurned(localizer(feature)) ?? ofNavaid(undefined, role);
    case "HoldingPattern":
      return ofTurned(holding(feature));
    case "DesignatedPoint": {
      const own = point(role);
      return {
        label: withRole(role.isWaypoint ? "waypoint" : "significant point", role),
        drawing: role.isFlyOver ? joined(own, FLY_OVER) : own,
        color: "lines",
      };
    }
    case "AirportHeliport": {
      const [label, drawing] = aerodrome(feature);
      const text = textOf(feature, "locationIndicatorICAO");
      return { label, drawing, color: "aerodrome", ...(text !== undefined && { text }) };
    }
    case "VerticalStructure":
      return { ...obstacle(feature), color: "lines" };
    default: {
      const equipment = EQUIPMENT.get(type);
      if (equipment !== undefined) {
        return ofNavaid(equipment, role);
      }
      const [label, drawing] = GROUND.get(type) ?? [];
      return label === undefined || drawing === undefined
        ? undefined
        : { label, drawing, color: type === "AeronauticalGroundLight" ? "lines" : "aerodrome" };
    }
  }
}

function contentOf(drawing: Drawing, color: string, halo: string): readonly PathElement[] {
  const { lines = "", filled = "", thin = "" } = drawing;
  return [
    { data: `${lines}${thin}`, stroke: halo, strokeWidth: LINE + 2 * HALO },
    { data: filled, stroke: halo, strokeWidth: 2 * HALO },
    { data: filled, fill: color },
    { data: lines, stroke: color, strokeWidth: LINE },
    { data: thin, stroke: color, strokeWidth: THIN },
  ];
}

const keyOf = (label: string, size: number, color: string, colors: ChartColors): string =>
  `chart/${JSON.stringify([label, size, color, colors.halo])}`;

/**
 * Draws the symbol of a feature as aeronautical charts have it, by Annex 4 of ICAO, Appendix 2:
 *
 * - radio navigation aids, by the `type` of a `Navaid`, or a single `VOR`, `DME`, `NDB` or `TACAN`,
 * - designated points, and with `role` which points are compulsory for reports, waypoints, or to fly over,
 * - airports and heliports, whether they are civil, military or closed,
 * - obstacles, whether they are lighted, high, or in a group, and wind turbines,
 * - holdings and localizers, turned to their course,
 * - lights, hot spots, and where helicopters land.
 *
 * It is for the points of a map. {@link chartStyle} is for areas and lines.
 *
 * @param feature - The properties of a GeoJSON feature of `@aixm-ts/geojson`.
 * @param options - The size, the colors, and what the point is for routes.
 * @returns The image, or `undefined` when the charts have no symbol for the feature, or when it has no
 * course to turn a holding to. The foot of an obstacle lies on the place, and the middle of all others.
 *
 * @example
 * ```ts
 * import { chartSymbol } from "@aixm-ts/symbols";
 *
 * const symbol = chartSymbol({ "@type": "Navaid", type: "VOR_DME", designator: "KAV" });
 * symbol?.label; // "VOR/DME"
 * symbol?.text; // "KAV"
 * ```
 */
export function chartSymbol(
  feature: ChartFeature,
  { size = GRID, colors, role = {} }: ChartSymbolOptions = {},
): ChartSymbol | undefined {
  const one = found(feature, role);
  if (one === undefined) {
    return undefined;
  }
  const { label, drawing, color, anchor, grid = GRID, bearing = 0 } = one;
  const all = colorsOf(colors);
  const symbol = symbolOf({
    content: contentOf(drawing, all[color], all.halo),
    label,
    // The label rounds a bearing, and the image does not.
    key: keyOf(`${label}/${bearing}`, size, all[color], all),
    size: (size * grid) / GRID,
    grid: [grid, grid],
    bearing,
    anchor,
  });
  return {
    ...symbol,
    text: one.text ?? textOf(feature, "designator") ?? textOf(feature, "name") ?? "",
  };
}
