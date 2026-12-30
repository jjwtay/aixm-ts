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
import { type FoundGeometry, propertiesOf } from "./properties.js";
import { SegmentEnds } from "./segment-ends.js";
import { type Shape, stringOf } from "./shape.js";
import { everySlice, type Member, membersOf, type Slice, stateSlice } from "./slices.js";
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
 * `interpretation` and `validTime`. With the option `date` there is one state of each
 * AIXM feature in their place, as `stateAt` of `@aixm-ts/parser` gives it.
 *
 * GeoJSON has the longitude first, in WGS 84. Coordinates with the latitude first
 * are turned around, going by the `srsName`. Arcs and circles are written as lines.
 * Links to other geometries of the message are followed.
 *
 * A segment of a route can have links to its two ends and no line. With the option
 * `segmentLines` it gets one between them.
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
 * without `onReport`. A `RangeError` when `date` is not valid, or, unless `errors` is one
 * of those two, when the time of a time slice cannot be read with a `date`.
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
  const { axisOrder = "auto", arcSegments = 64, errors = "throw", date, reproject } = options;
  const onReport = errors === "ignore" ? undefined : options.onReport;
  if (errors === "report" && onReport === undefined) {
    throw new TypeError('errors: "report" needs the option onReport');
  }
  if (date !== undefined && Number.isNaN(date.getTime())) {
    throw new RangeError("the date is not valid");
  }
  const messageSrsName = boundsSrsName(message) ?? options.srsName;
  const findIn = geometryFinder(message, messageSrsName);
  const segmentEnds = new SegmentEnds(message, {
    date,
    convert: (geometry, feature) => convert(geometry, feature, () => {}),
    report: (report) => onReport?.(report),
  });

  function convert(
    geometry: Shape,
    feature: AixmFeature,
    report: (text: string) => void,
  ): Geometry | null {
    const srsName = boundsSrsName(feature) ?? messageSrsName;
    const gml = toGml(geometry, srsName, {
      find: findIn(feature),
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

  /** The GeoJSON of a geometry in the time slice at `slicePlace`. */
  function geometryOf(
    { geometry, path }: FoundGeometry,
    { feature, path: slicePath }: Member,
  ): Geometry | null {
    const place = { path: `${slicePath}.${path}`, feature };
    try {
      return convert(geometry, feature, (text) => onReport?.({ ...place, message: text }));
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

  /** The time slices to convert of one feature, which can be in several members. */
  function slicesOf(members: readonly [Member, ...Member[]]): readonly Slice[] {
    if (date === undefined) {
      return members.flatMap(everySlice);
    }
    try {
      return stateSlice(members, date, (report) => onReport?.(report));
    } catch (error) {
      if (errors === "throw" || !(error instanceof RangeError)) {
        throw error;
      }
      onReport?.({ ...members[0], message: error.message });
      return [];
    }
  }

  function featuresOf(
    members: readonly [Member, ...Member[]],
  ): Feature<Geometry | null, AixmProperties>[] {
    for (const place of members) {
      reportOthers(place.feature, OF_FEATURE, place);
    }
    const [{ feature }] = members;
    const identifier = stringOf(feature.identifier?.value);
    return slicesOf(members).flatMap((slice): Feature<Geometry | null, AixmProperties>[] => {
      const { properties, geometries } = propertiesOf(slice.shape);
      const all = {
        "@type": feature.kind,
        "@id": feature.id,
        ...(identifier === undefined ? {} : { "@identifier": identifier }),
        ...(slice.changes.length === 0 ? {} : { "@changes": slice.changes }),
      };
      const line =
        options.segmentLines === true && feature.kind === "RouteSegment"
          ? segmentEnds.lineOf(slice)
          : undefined;
      if (geometries.length === 0 && line === undefined) {
        return [{ type: "Feature", geometry: null, properties: { ...all, ...properties } }];
      }
      const converted = geometries.map((found): Feature<Geometry | null, AixmProperties> => ({
        type: "Feature",
        geometry: geometryOf(found, slice.placeOf(/^[^.[]*/.exec(found.path)?.[0] ?? "")),
        properties: { ...all, "@geometry": found.path, ...properties },
      }));
      if (line === undefined) {
        return converted;
      }
      const madeFrom = ["start", "end"];
      return [
        ...converted,
        {
          type: "Feature",
          geometry: line,
          properties: { ...all, "@madeFrom": madeFrom, ...properties },
        },
      ];
    });
  }

  reportOthers(message, OF_MESSAGE, { path: "" });
  const membersAt = membersOf(message, date !== undefined);
  return {
    type: "FeatureCollection",
    features: message.hasMember.flatMap((member, index) => {
      if (member.AbstractAIXMFeature === undefined) {
        const { href } = member;
        const text =
          href === undefined
            ? "there is no feature in the member"
            : `the link to "${href}" is not followed`;
        onReport?.({ path: `hasMember[${index}]`, message: text });
        return [];
      }
      const [first, ...others] = membersAt.get(index) ?? [];
      return first === undefined ? [] : featuresOf([first, ...others]);
    }),
  };
}
