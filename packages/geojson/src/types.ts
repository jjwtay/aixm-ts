/** Public types of @aixm-ts/geojson. */
import type { AixmDocument } from "@aixm-ts/parser";
import type { CoordinatesError } from "@gml-ts/parser";

/**
 * A message that {@link toGeoJson} converts, of any version that `@aixm-ts/parser`
 * reads: the `message` that its `parseAixm` returns.
 */
export type AixmMessage = AixmDocument["message"];

/** A feature of a message, such as an `AirportHeliport`. Compare `kind` to tell which. */
export type AixmFeature = NonNullable<AixmMessage["hasMember"][number]["AbstractAIXMFeature"]>;

/**
 * The properties of a GeoJSON feature: those of the time slice, by their names in
 * AIXM, and six that begin with `@`.
 */
export interface AixmProperties {
  /** The name of the AIXM feature, such as `"Airspace"`. */
  readonly "@type": string;
  /**
   * The `gml:id` of the AIXM feature. Links such as `#RWY_1` lead to it, but only those in the
   * same file: another file can have the same for something else.
   */
  readonly "@id"?: string;
  /** The `gml:identifier` of the AIXM feature, which is a UUID. The files of the FAA have none. */
  readonly "@identifier"?: string;
  /**
   * Which geometry of the time slice this is, as the path to it in these properties:
   * `"ARP"`, or `"geometryComponent[0].theAirspaceVolume.horizontalProjection"`.
   * There is none for a time slice without a geometry.
   */
  readonly "@geometry"?: string;
  /**
   * With the option `segmentLines`: the properties that the geometry was made of, `["start", "end"]`.
   * There is none for a geometry that is in the message.
   */
  readonly "@madeFrom"?: readonly string[];
  /**
   * With the option `date`: the names of the properties that are temporary then, such as
   * `["availability"]`. There is none when nothing is temporary.
   */
  readonly "@changes"?: readonly string[];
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
   * Converts the state of each AIXM feature at this moment, in the place of its time
   * slices: the baseline with the temporary changes in it. A feature without a baseline
   * then is left out, and reported.
   *
   * @defaultValue None: every time slice is converted.
   */
  readonly date?: Date;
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
   * Gives a `RouteSegment` without a `curveExtent` a line from its start to its end, when the
   * message has both positions. The files of the FAA have no lines for their routes. The line is
   * straight in degrees and not in the message, so `"@madeFrom"` in the properties tells it. An
   * end without a position is reported.
   *
   * Without `date`, a point with several time slices is where the last of them says that is not
   * temporary.
   *
   * With `parseAixmStream` the ends can be in other pieces: see {@link segmentLine}.
   *
   * @defaultValue `false`: such a segment has no geometry.
   */
  readonly segmentLines?: boolean;
  /**
   * What happens with a geometry that cannot be converted. `"throw"` throws a
   * {@link CoordinatesError}. `"report"` calls `onReport`, gives the feature
   * without a geometry, and goes on. `"ignore"` does the same without reports: it
   * never calls `onReport`.
   *
   * @defaultValue `"throw"`
   */
  readonly errors?: "throw" | "report" | "ignore";
  /**
   * Is called for all that the message has and the result does not.
   * `errors: "report"` needs it, and `errors: "ignore"` never calls it.
   */
  readonly onReport?: (report: ToGeoJsonReport) => void;
}
