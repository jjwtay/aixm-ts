/** Links to geometries of the message, such as `xlink:href="#border"`. */
import { geometryIn, isShape, type Shape, stringOf } from "./shape.js";

/** A geometry with the reference system that it has where it is. */
export interface Target {
  readonly shape: Shape;
  readonly srsName: string | undefined;
}

export type FindGeometry = (id: string) => Target | undefined;

function collect(value: unknown, outer: string | undefined, found: Map<string, Target>): void {
  if (Array.isArray(value)) {
    // A list of numbers has nothing in it, and can be long.
    if (typeof value[0] !== "number") {
      for (const item of value) {
        collect(item, outer, found);
      }
    }
    return;
  }
  if (!isShape(value)) {
    return;
  }
  const srsName = stringOf(value.srsName) ?? outer;
  // One of these can be without its `kind`, which the property has.
  for (const shape of [geometryIn(value), value]) {
    const id = stringOf(shape?.id);
    if (shape?.kind !== undefined && id !== undefined && !found.has(id)) {
      found.set(id, { shape, srsName: stringOf(shape.srsName) ?? srsName });
    }
  }
  for (const inner of Object.values(value)) {
    collect(inner, srsName, found);
  }
}

/**
 * Finds geometries by id: in `feature` first, and then in all of `message`. An id is of
 * one file only, and a message can be put together from several. Each is gone through
 * when the first is asked for.
 */
export function geometryFinder(
  message: object,
  srsName: string | undefined,
): (feature: object) => FindGeometry {
  const indexes = new Map<object, ReadonlyMap<string, Target>>();
  function indexOf(object: object): ReadonlyMap<string, Target> {
    const known = indexes.get(object);
    if (known !== undefined) {
      return known;
    }
    const found = new Map<string, Target>();
    collect(object, srsName, found);
    indexes.set(object, found);
    return found;
  }
  return (feature) => (id) => indexOf(feature).get(id) ?? indexOf(message).get(id);
}
