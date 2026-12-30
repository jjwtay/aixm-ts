/** Makes geometries of GML out of those of AIXM, so that `@gml-ts/geojson` can convert them. */
import { gmlIdOf } from "@aixm-ts/parser/features";
import { CoordinatesError, parseCoordinates } from "@gml-ts/parser";

import { type ArcOptions, type Center, centerArcLine } from "./center-arcs.js";
import type { FindGeometry } from "./links.js";
import { gmlKind, isShape, type Shape, stringOf } from "./shape.js";

/** What the geometries of AIXM have beside those of GML. */
const AIXM_ONLY: ReadonlySet<string> = new Set([
  "horizontalAccuracy",
  "annotation",
  "elevation",
  "geoidUndulation",
  "verticalDatum",
  "verticalAccuracy",
  "extension",
]);

/** The property that holds a geometry in GML, by the `kind` of the geometry. */
const HOLDER_OF: ReadonlyMap<string, string> = new Map([
  ["Point", "Point"],
  ["LineString", "AbstractCurve"],
  ["Curve", "AbstractCurve"],
  ["CompositeCurve", "AbstractCurve"],
  ["OrientableCurve", "AbstractCurve"],
  ["Polygon", "AbstractSurface"],
  ["Surface", "AbstractSurface"],
  ["CompositeSurface", "AbstractSurface"],
  ["OrientableSurface", "AbstractSurface"],
]);

/** Links in links at most. More are one that comes back to where it is. */
const MAX_LINKS = 32;

export interface GmlOptions extends ArcOptions {
  readonly find: FindGeometry;
  /** Is called with the name of each value that a geometry in the geometry has, and GML has not. */
  readonly onLeftOut: (name: string) => void;
}

interface State {
  readonly srsName: string | undefined;
  readonly links: number;
  /** Whether this is in a geometry that is reached by a link. What it has is in its own feature. */
  readonly isLinked: boolean;
}

const missingSrsName = () =>
  new CoordinatesError("the geometry has no srsName: give the option srsName");

/** `geometry` as one of GML. `srsName` is for one that has none. */
export function toGml(geometry: Shape, srsName: string | undefined, options: GmlOptions): Shape {
  function follow(href: string, state: State): Shape {
    const id = gmlIdOf(href);
    const target = id === undefined ? undefined : options.find(id);
    const holder = HOLDER_OF.get(gmlKind(String(target?.shape.kind)));
    if (target === undefined || holder === undefined) {
      throw new CoordinatesError(`there is no geometry "${href}" in the message`);
    }
    if (state.links >= MAX_LINKS) {
      throw new CoordinatesError("a geometry is in itself");
    }
    const inside = { srsName: target.srsName, links: state.links + 1, isLinked: true };
    const shape = shapeOf(target.shape, inside, false);
    return {
      [holder]: target.srsName === undefined ? shape : { srsName: target.srsName, ...shape },
    };
  }

  function centerOf(arc: Shape, state: State): Center {
    const property = arc.pointProperty ?? arc.pointRep;
    const held = isShape(property) ? shapeOf(property, state, true).Point : undefined;
    const holder = isShape(held) ? held : arc;
    const { pos, posList, coordinates } = holder;
    const place = [pos, posList].find(isShape);
    const text = isShape(coordinates) ? stringOf(coordinates.value) : undefined;
    const position =
      place === undefined && text !== undefined
        ? parseCoordinates({ ...(coordinates as object), value: text })[0]
        : place?.value;
    const system = stringOf(place?.srsName) ?? stringOf(holder.srsName) ?? state.srsName;
    if (system === undefined) {
      throw missingSrsName();
    }
    if (!isPosition(position)) {
      throw new CoordinatesError("the centre of an arc needs one position");
    }
    return { position, srsName: system };
  }

  function valueOf(value: unknown, state: State): unknown {
    if (Array.isArray(value)) {
      return typeof value[0] === "number" ? value : value.map((item) => valueOf(item, state));
    }
    return isShape(value) ? shapeOf(value, state, true) : value;
  }

  function shapeOf(shape: Shape, outer: State, isInside: boolean): Shape {
    const state = { ...outer, srsName: stringOf(shape.srsName) ?? outer.srsName };
    const kind = stringOf(shape.kind);
    if (kind === "CircleByCenterPoint" || kind === "ArcByCenterPoint") {
      const center = centerOf(shape, state);
      return centerArcLine(shape, center, state.srsName ?? center.srsName, options);
    }
    const isPositions = Array.isArray(shape.value) || shape.coordinates !== undefined;
    if (isPositions && state.srsName === undefined) {
      throw missingSrsName();
    }

    const isOfAixm = kind !== undefined && gmlKind(kind) !== kind;
    const result: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(shape)) {
      if (!isOfAixm || !AIXM_ONLY.has(name)) {
        result[name] = valueOf(value, state);
      } else if (isInside && !state.isLinked) {
        options.onLeftOut(name);
      }
    }
    if (kind !== undefined) {
      result.kind = gmlKind(kind);
    }
    // A property has the geometry in it, or else a link to it.
    const href = stringOf(shape.href);
    const isEmpty = !Object.values(shape).some((value) => typeof value === "object");
    return href !== undefined && isEmpty ? follow(href, state) : result;
  }

  return shapeOf(geometry, { srsName, links: 0, isLinked: false }, false);
}

function isPosition(value: unknown): value is readonly number[] {
  return Array.isArray(value) && (value.length === 2 || value.length === 3);
}
