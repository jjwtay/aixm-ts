import { toGeoJson as gmlToGeoJson } from "@gml-ts/geojson";
import { CoordinatesError, type GmlGeometry } from "@gml-ts/parser";
import type { Feature, FeatureCollection, Geometry } from "geojson";

import type {
  AixmFeature,
  AixmMessage,
  AixmProperties,
  ToGeoJsonOptions,
  ToGeoJsonReport,
} from "../types.js";
import { geometryFinder } from "./links.js";
import { type FoundGeometry, heldIn, propertiesOf } from "./properties.js";
import { isShape, type Shape, stringOf } from "./shape.js";
import { toGml } from "./to-gml.js";

/** What the result has of a message, or does not need to have. */
const OF_MESSAGE: ReadonlySet<string> = new Set(["kind", "id", "boundedBy", "hasMember"]);
const OF_FEATURE: ReadonlySet<string> = new Set([
  "kind",
  "id",
  "boundedBy",
  "identifier",
  "timeSlice",
]);

/** The reference system in the `boundedBy` of a feature or a message. */
function boundsSrsName({ boundedBy }: Pick<AixmFeature, "boundedBy">): string | undefined {
  return boundedBy?.Envelope?.srsName;
}

/**
 * Converts an AIXM message to GeoJSON.
 *
 * Each geometry of a time slice is a feature, and a time slice without one is a
 * feature whose geometry is `null`. So an airport with a reference point and a
 * boundary gives two, and an airspace one for each of its volumes. `"@geometry"` in
 * the properties tells them apart. The time slices are not merged: compare
 * `interpretation` and `validTime`.
 *
 * GeoJSON has the longitude first, in WGS 84. Coordinates with the latitude first
 * are turned around, going by the `srsName`. Arcs and circles are written as lines.
 * Links to other geometries of the message are followed.
 *
 * An airspace that is made of others has no geometry for those parts, since they are
 * not computed. Its `operation` and `contributorAirspace` are in the properties.
 *
 * @param message - The message, as `parseAixm` of `@aixm-ts/parser` returns it, or
 * `parseAIXMBasicMessage` of an entry point for one version.
 * @param options - See {@link ToGeoJsonOptions}.
 * @returns The features, in the order of the message.
 * @throws {@link CoordinatesError} when a geometry cannot be converted, unless
 * `errors` is `"report"` or `"ignore"`, and a `TypeError` when it is `"report"`
 * without `onReport`.
 *
 * @example
 * ```ts
 * import { toGeoJson } from "@aixm-ts/geojson";
 * import { parseAixm } from "@aixm-ts/parser";
 *
 * const geojson = toGeoJson(parseAixm(xml, adapter).message, {
 *   errors: "report",
 *   onReport: ({ path, message }) => console.warn(path, message),
 * });
 * ```
 */
export function toGeoJson(
  message: AixmMessage,
  options: ToGeoJsonOptions = {},
): FeatureCollection<Geometry | null, AixmProperties> {
  const { axisOrder = "auto", arcSegments = 64, errors = "throw", reproject } = options;
  const onReport = errors === "ignore" ? undefined : options.onReport;
  if (errors === "report" && onReport === undefined) {
    throw new TypeError('errors: "report" needs the option onReport');
  }
  const messageSrsName = boundsSrsName(message) ?? options.srsName;
  const find = geometryFinder(message, messageSrsName);

  function convert(geometry: Shape, srsName: string | undefined, report: (text: string) => void) {
    const gml = toGml(geometry, srsName, {
      find,
      axisOrder,
      arcSegments,
      onLeftOut: (name) => report(`the ${name} of a geometry in the geometry is left out`),
    });
    const { features } = gmlToGeoJson(
      {
        version: "3.2",
        // The parser checked it against the schema, and `toGml` gave it the names of GML.
        content: { kind: "Geometry", geometry: gml as unknown as GmlGeometry<"3.2"> },
      },
      {
        axisOrder,
        arcSegments,
        ...(srsName === undefined ? {} : { srsName }),
        ...(reproject === undefined ? {} : { reproject }),
      },
    );
    return features[0]?.geometry ?? null;
  }

  function geometryOf(
    { geometry, path }: FoundGeometry,
    feature: AixmFeature,
    slicePath: string,
  ): Geometry | null {
    const place = { path: `${slicePath}.${path}`, feature };
    try {
      return convert(geometry, boundsSrsName(feature) ?? messageSrsName, (text) =>
        onReport?.({ ...place, message: text }),
      );
    } catch (error) {
      if (!(error instanceof CoordinatesError)) {
        throw error;
      }
      if (errors === "throw") {
        throw new CoordinatesError(`${place.path}: ${error.message}`, { cause: error });
      }
      onReport?.({ ...place, message: error.message, error });
      return null;
    }
  }

  function reportOthers(
    object: object,
    known: ReadonlySet<string>,
    place: Pick<ToGeoJsonReport, "path" | "feature">,
  ): void {
    for (const name of Object.keys(object).filter((key) => !known.has(key))) {
      const path = place.path === "" ? name : `${place.path}.${name}`;
      onReport?.({ ...place, path, message: `${name} is not part of a time slice, and left out` });
    }
  }

  function featuresOf(
    feature: AixmFeature,
    memberPath: string,
  ): Feature<Geometry | null, AixmProperties>[] {
    reportOthers(feature, OF_FEATURE, { path: memberPath, feature });
    const identifier = stringOf(feature.identifier?.value);
    const slices: readonly object[] = feature.timeSlice;
    return slices.flatMap((property, index): Feature<Geometry | null, AixmProperties>[] => {
      const slice = isShape(property) ? (heldIn(property) ?? property) : {};
      const { properties, geometries } = propertiesOf(slice);
      const all = {
        "@type": feature.kind,
        ...(identifier === undefined ? {} : { "@identifier": identifier }),
      };
      if (geometries.length === 0) {
        return [{ type: "Feature", geometry: null, properties: { ...all, ...properties } }];
      }
      return geometries.map((found) => ({
        type: "Feature",
        geometry: geometryOf(found, feature, `${memberPath}.timeSlice[${index}]`),
        properties: { ...all, "@geometry": found.path, ...properties },
      }));
    });
  }

  reportOthers(message, OF_MESSAGE, { path: "" });
  return {
    type: "FeatureCollection",
    features: message.hasMember.flatMap((member, index) => {
      const path = `hasMember[${index}]`;
      if (member.AbstractAIXMFeature === undefined) {
        const { href } = member;
        const text =
          href === undefined
            ? "there is no feature in the member"
            : `the link to "${href}" is not followed`;
        onReport?.({ path, message: text });
        return [];
      }
      return featuresOf(member.AbstractAIXMFeature, path);
    }),
  };
}
