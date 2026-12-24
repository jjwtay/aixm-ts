/** Public types of @aixm-ts/geojson. */
import type { parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";
import type { CoordinatesError } from "@gml-ts/parser";

/** A message that {@link toGeoJson} converts, as `parseAIXMBasicMessage` of `@aixm-ts/parser/aixm511` returns it. */
export type AixmMessage = ReturnType<typeof parseAIXMBasicMessage>;

/** A feature of a message, such as an `AirportHeliport`. Compare `kind` to tell which. */
export type AixmFeature = NonNullable<AixmMessage["hasMember"][number]["AbstractAIXMFeature"]>;

/**
 * The properties of a GeoJSON feature: those of the time slice, by their names in
 * AIXM, and three that begin with `@`.
 */
export interface AixmProperties {
  /** The name of the AIXM feature, such as `"Airspace"`. */
  readonly "@type": string;
  /** The `gml:identifier` of the AIXM feature, which is a UUID. */
  readonly "@identifier"?: string;
  /**
   * Which geometry of the time slice this is, as the path to it in these properties:
   * `"ARP"`, or `"geometryComponent[0].theAirspaceVolume.horizontalProjection"`.
   * There is none for a time slice without a geometry.
   */
  readonly "@geometry"?: string;
  readonly [name: string]: unknown;
}

/** Something of the message that is not in the result of {@link toGeoJson}. */
export interface ToGeoJsonReport {
  /** Where it is, such as `hasMember[0].timeSlice[0].ARP`. */
  readonly path: string;
  /** What happened, for people. */
  readonly message: string;
  /** The feature it is in. There is none for what the message itself has. */
  readonly feature?: AixmFeature;
  /** Why a geometry was left out, with `errors: "report"`. */
  readonly error?: CoordinatesError;
}

/** Options of {@link toGeoJson}. */
export interface ToGeoJsonOptions {
  /**
   * The reference system of geometries that have no `srsName`, and none in the
   * `boundedBy` of their feature or message.
   *
   * @defaultValue None: such a geometry is an error.
   */
  readonly srsName?: string;
  /**
   * The order of the coordinates: `"xy"` has the longitude or easting first.
   * `"auto"` goes by the `srsName`: `urn:ogc:def:crs:EPSG::4326`, which AIXM uses,
   * has the latitude first.
   *
   * @defaultValue `"auto"`
   */
  readonly axisOrder?: "auto" | "xy" | "yx";
  /**
   * Converts a position to the longitude and latitude that GeoJSON has, with a
   * library such as `proj4`. It gets the longitude or easting first, and the
   * `srsName`. `false` keeps the coordinates of any reference system.
   *
   * @defaultValue None: WGS 84 and the systems within about two metres of it are
   * kept, and any other is an error.
   */
  readonly reproject?:
    | ((position: readonly number[], srsName: string | undefined) => readonly number[])
    | false;
  /**
   * How many lines a whole circle is made of. GeoJSON has no arcs.
   *
   * @defaultValue `64`
   */
  readonly arcSegments?: number;
  /**
   * What happens with a geometry that cannot be converted. `"throw"` throws a
   * {@link CoordinatesError}. `"report"` calls `onReport`, gives the feature
   * without a geometry, and goes on.
   *
   * @defaultValue `"throw"`
   */
  readonly errors?: "throw" | "report";
  /**
   * Is called for all that the message has and the result does not.
   * `errors: "report"` needs it.
   */
  readonly onReport?: (report: ToGeoJsonReport) => void;
}
