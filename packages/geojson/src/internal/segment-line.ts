/** A line for a segment of a route that has none: from its start to its end. */
import type { LineString } from "geojson";

import { isShape, type Shape, stringOf } from "./shape.js";

/** What a segment has at its `start` or `end`: a link to a point, or a position of its own. */
export function pointAt(end: unknown): Shape | undefined {
  const held = isShape(end) && isShape(end.EnRouteSegmentPoint) ? end.EnRouteSegmentPoint : end;
  return isShape(held)
    ? Object.entries(held)
        .filter(([name]) => name.startsWith("pointChoice_"))
        .map(([, point]) => point)
        .find(isShape)
    : undefined;
}

export const linkAt = (end: unknown): string | undefined => stringOf(pointAt(end)?.href);

/** `longitude`, or beyond 180 degrees when it is nearer to `from` there, so that a line has no jump. */
function nearest(longitude: number, from: number): number {
  const isInDegrees = Math.abs(longitude) <= 180 && Math.abs(from) <= 180;
  if (!isInDegrees || Math.abs(longitude - from) <= 180) {
    return longitude;
  }
  return longitude < from ? longitude + 360 : longitude - 360;
}

export function lineBetween(start: readonly number[], end: readonly number[]): LineString {
  const [x = Number.NaN, y = Number.NaN] = start;
  const [endX = Number.NaN, endY = Number.NaN] = end;
  return {
    type: "LineString",
    coordinates: [
      [x, y],
      [nearest(endX, x), endY],
    ],
  };
}

/**
 * Makes the line of a route segment from the positions of its two ends, for a file that is read in
 * pieces. A segment and its ends can be in different pieces, and the option `segmentLines` of
 * {@link toGeoJson} only finds ends that are in the same message.
 *
 * The line is straight in degrees, and not the path of an aircraft. Over the 180th meridian the
 * longitude of the end goes beyond 180 degrees, so that the line has no jump.
 *
 * @param segment - The properties of the segment, as {@link toGeoJson} gives them. Its `start` and
 * `end` are enough.
 * @param positionOf - Gives the position that a link leads to, with the longitude first: the
 * `coordinates` of the `Point` of that feature. It gets the link as it is in the file, such as
 * `urn:uuid:` and a UUID. `gmlIdOf` of `@aixm-ts/parser` reads one to a `gml:id`.
 * @returns The line, or `undefined` when an end has no position or no link. An end with a position
 * of its own has no link: {@link toGeoJson} gives that position as a feature.
 *
 * @example
 * ```ts
 * import { segmentLine, toGeoJson } from "@aixm-ts/geojson";
 * import { gmlIdOf, parseAixmStream } from "@aixm-ts/parser";
 *
 * const positions = new Map<string | undefined, readonly number[]>();
 * const segments = [];
 * for await (const { message } of parseAixmStream(stream, saxAdapter)) {
 *   for (const feature of toGeoJson(message).features) {
 *     if (feature.geometry?.type === "Point") {
 *       positions.set(feature.properties["@id"], feature.geometry.coordinates);
 *     } else if (feature.properties["@type"] === "RouteSegment") {
 *       segments.push(feature);
 *     }
 *   }
 * }
 * for (const segment of segments) {
 *   segment.geometry ??=
 *     segmentLine(segment.properties, (link) => positions.get(gmlIdOf(link))) ?? null;
 * }
 * ```
 */
export function segmentLine(
  segment: Readonly<Record<string, unknown>>,
  positionOf: (link: string) => readonly number[] | undefined,
): LineString | undefined {
  const [start, end] = [segment.start, segment.end].map((one) => {
    const link = linkAt(one);
    return link === undefined ? undefined : positionOf(link);
  });
  return start === undefined || end === undefined ? undefined : lineBetween(start, end);
}
