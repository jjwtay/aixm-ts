import type { ChartColors, ChartFeature, ChartStyle, ChartStyleOptions } from "../types.js";
import { airspaceLine, isRestricted, type Line, SOLID } from "./airspace-lines.js";
import { colorsOf } from "./colors.js";
import { limitsOf } from "./heights.js";
import { obstacle } from "./obstacle-drawings.js";
import { at, listOf, parentOf, property, textOf } from "./properties.js";
import { capitalized } from "./symbol-of.js";

/** The words that are known, as one text. */
const words = (...all: readonly (string | undefined)[]): string => all.filter(Boolean).join(" ");
const parts = (separator: string, ...all: readonly string[]): string =>
  all.filter((one) => one !== "").join(separator);

function style(
  color: string,
  line: Line,
  { text, label, fillOpacity = 0 }: { text: string; label: string; fillOpacity?: number },
): ChartStyle {
  return { color, ...line, fillOpacity, text, label: capitalized(label) };
}

function ofAirspace(feature: ChartFeature, colors: ChartColors): ChartStyle {
  const type = textOf(feature, "type");
  const found = listOf(feature, "class").map((one) => textOf(one, "classification"));
  const classes = [...new Set(found.filter((one) => one !== undefined))].toSorted();
  const [kind, line] = airspaceLine(type, classes);
  const [name, designator] = [textOf(feature, "name"), textOf(feature, "designator")];
  const limits = limitsOf(at(feature, parentOf(feature["@geometry"] ?? "")));
  const isArea = isRestricted(line);
  const own = isArea ? (designator ?? name) : (name ?? designator);
  const text = isArea ? own : words(type?.replace(/^OTHER:|_P$/g, ""), own, classes.join("/"));
  const classText = classes.length === 0 ? "" : `class ${classes.join("/")}`;
  const isClassA = line.edge === "band" && classes[0] === "A";
  return style(isClassA ? colors.classA : colors.lines, line, {
    text: parts("\n", text ?? "", limits.text),
    label: parts(", ", words(kind, own), classText, limits.label),
  });
}

function ofRoute(feature: ChartFeature, { lines }: ChartColors): ChartStyle {
  const route = textOf(property(feature, "routeFormed"), "title");
  const limits = limitsOf(feature);
  return style(lines, SOLID, {
    text: parts("\n", route ?? "", limits.text),
    label: parts(", ", words("route segment", route), limits.label),
  });
}

/** The surfaces of an aerodrome, and how much they are filled. */
const SURFACES: ReadonlyMap<string | undefined, readonly [label: string, opacity: number]> =
  new Map([
    ["RunwayElement", ["runway", 1]],
    ["TaxiwayElement", ["taxiway", 0.25]],
    ["ApronElement", ["apron", 0.25]],
    ["TouchDownLiftOff", ["touchdown and lift-off area", 0]],
    ["GuidanceLine", ["guidance line", 0]],
  ]);

/**
 * Gives the style of an area or a line as aeronautical charts have it, by Annex 4 of ICAO, Appendix 2:
 *
 * - airspaces: ticks for a flight information region, slanted lines for prohibited, restricted and danger
 *   areas, broken lines for control zones, and a band by the class of controlled airspace,
 * - segments of routes,
 * - runways, taxiways and aprons,
 * - obstacles that are lines or areas, in a plain line.
 *
 * It is for the lines and areas of a map. {@link chartSymbol} is for points.
 *
 * @param feature - The properties of a GeoJSON feature of `@aixm-ts/geojson`.
 * @param options - The colors.
 * @returns The style, as plain data, or `undefined` when the charts have none for the feature. What is
 * along the edge is not in the style of most maps: {@link edgePath} draws it. The line alone shows the
 * right area too.
 *
 * @example
 * ```ts
 * import { chartStyle } from "@aixm-ts/symbols";
 *
 * const style = chartStyle({ "@type": "Airspace", type: "D", designator: "EAD4" });
 * style?.edge; // "hatched"
 * style?.label; // "Danger area EAD4"
 * ```
 */
export function chartStyle(
  feature: ChartFeature,
  options: ChartStyleOptions = {},
): ChartStyle | undefined {
  const colors = colorsOf(options.colors);
  const type = feature["@type"];
  switch (type) {
    case "Airspace":
      return ofAirspace(feature, colors);
    case "RouteSegment":
      return ofRoute(feature, colors);
    case "VerticalStructure":
      return style(colors.lines, SOLID, { ...obstacle(feature), fillOpacity: 0.15 });
    default: {
      const [label, fillOpacity] = SURFACES.get(type) ?? [];
      return label === undefined || fillOpacity === undefined
        ? undefined
        : style(colors.aerodrome, { ...SOLID, width: 1 }, { text: "", label, fillOpacity });
    }
  }
}
