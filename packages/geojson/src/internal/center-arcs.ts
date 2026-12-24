/** Arcs and circles given by their centre, which `@gml-ts/geojson` does not convert. */
import { CoordinatesError, parseSrsName } from "@gml-ts/parser";

import { destination } from "./geodesic.js";
import type { Shape } from "./shape.js";
import { degreesOf, metresOf } from "./units.js";

/** Where the centre of an arc is, as the document has it. */
export interface Center {
  readonly position: readonly number[];
  readonly srsName: string;
}

export interface ArcOptions {
  readonly axisOrder: "auto" | "xy" | "yx";
  /** How many lines a whole circle has. */
  readonly arcSegments: number;
}

/** Geographic systems of the EPSG that are not from 4000 to 4999, where most are. */
const MORE_GEOGRAPHIC: ReadonlySet<number> = new Set([6318, 6319, 6668, 6697, 7843, 7844]);

/** The order of the axes of a system that has longitudes and latitudes. */
function geographicOrder(srsName: string, axisOrder: ArcOptions["axisOrder"]): "xy" | "yx" {
  const srs = parseSrsName(srsName);
  const code = Number(srs?.code);
  const isGeographic =
    srs?.authority === "OGC" || (code >= 4000 && code <= 4999) || MORE_GEOGRAPHIC.has(code);
  const order = axisOrder === "auto" ? srs?.axisOrder : axisOrder;
  if (!isGeographic || order === undefined) {
    throw new CoordinatesError(
      `an arc by its centre needs longitudes and latitudes, which "${srsName}" is not known to have`,
    );
  }
  return order;
}

/** Whether two names are of one reference system, however they are written. */
function isSameSystem(a: string, b: string): boolean {
  const [first, second] = [parseSrsName(a), parseSrsName(b)];
  return (
    a === b ||
    (first !== undefined && first.authority === second?.authority && first.code === second.code)
  );
}

/**
 * The segment as lines, in the reference system `srsName` of its curve.
 *
 * GML measures the angles from the first axis to the second. With the latitude
 * first they are bearings, clockwise from the north, and otherwise counterclockwise
 * from the east. An arc to a smaller angle goes the other way around.
 */
export function centerArcLine(
  arc: Shape,
  center: Center,
  srsName: string,
  { axisOrder, arcSegments }: ArcOptions,
): Shape {
  if (!isSameSystem(center.srsName, srsName)) {
    throw new CoordinatesError("the centre of an arc has another reference system than its curve");
  }
  const centerOrder = geographicOrder(center.srsName, axisOrder);
  const order = geographicOrder(srsName, axisOrder);
  const [first = Number.NaN, second = Number.NaN] = center.position;
  const start = centerOrder === "yx" ? { lon: second, lat: first } : { lon: first, lat: second };
  const radius = metresOf(arc.radius, "radius");
  const isCircle = arc.kind === "CircleByCenterPoint";
  const from = isCircle ? 0 : degreesOf(arc.startAngle, "startAngle");
  const sweep = isCircle ? 360 : degreesOf(arc.endAngle, "endAngle") - from;
  if (sweep === 0) {
    throw new CoordinatesError("an arc needs two different angles");
  }

  // Less a little, so that a half circle is not a line more because of rounding.
  const steps = Math.max(2, Math.ceil((Math.abs(sweep) / 360) * arcSegments - 1e-9));
  const positions = Array.from({ length: steps + 1 }, (_, index) => {
    // A circle ends exactly where it begins.
    const angle = isCircle && index === steps ? from : from + (sweep * index) / steps;
    const { lon, lat } = destination(start, order === "yx" ? angle : 90 - angle, radius);
    return order === "yx" ? [lat, lon] : [lon, lat];
  });
  return {
    kind: "LineStringSegment",
    posList: { srsDimension: 2, value: positions.flat() },
  };
}
