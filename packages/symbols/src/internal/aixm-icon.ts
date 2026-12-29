import { AIXM_ICONS } from "../generated/aixm-icons.js";
import type { AixmIconOptions, ChartFeature, MapSymbol } from "../types.js";
import { capitalized, symbolOf } from "./symbol-of.js";

/** `AirportHeliport` as `airport heliport`. */
const spaced = (name: string): string =>
  name.replace(/(?<=[a-z])[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);

/**
 * Draws the icon that the AIXM team has for a type of feature, for a legend, a list or a tree. It
 * shows what type it is, and nothing else about the feature. On a map, use {@link chartSymbol}.
 *
 * The icons are those of [aixm/symbols](https://github.com/aixm/symbols), on a white square.
 *
 * @param feature - The name of an AIXM feature, such as `AirportHeliport`, or the properties of a GeoJSON
 * feature of `@aixm-ts/geojson`.
 * @param options - The size.
 * @returns The image, or `undefined` when there is none for the type, such as for `VerticalStructure`.
 *
 * @example
 * ```ts
 * import { aixmIcon } from "@aixm-ts/symbols";
 *
 * image.src = `data:image/svg+xml,${encodeURIComponent(aixmIcon("Airspace")?.svg ?? "")}`;
 * ```
 */
export function aixmIcon(
  feature: string | ChartFeature,
  { size = 32 }: AixmIconOptions = {},
): MapSymbol | undefined {
  const type = (typeof feature === "string" ? feature : feature["@type"]) ?? "";
  const icon = AIXM_ICONS.get(type);
  return (
    icon &&
    symbolOf({
      content: icon.paths,
      label: capitalized(spaced(type)),
      key: `aixm/${icon.code}/${size}`,
      size,
      grid: icon.grid,
    })
  );
}
