/** The properties of a time slice as those of a GeoJSON feature. */
import { geometryIn, isShape, type Shape } from "./shape.js";

/** What a geometry has that is in the GeoJSON geometry. */
const OF_GEOMETRY: ReadonlySet<string> = new Set([
  "kind",
  "pos",
  "coordinates",
  "segments",
  "patches",
  "srsName",
  "srsDimension",
  "axisLabels",
  "uomLabels",
]);

/** A geometry in a time slice, and the path to it in the properties. */
export interface FoundGeometry {
  readonly path: string;
  readonly geometry: Shape;
}

/**
 * The element in a property that has nothing else: the `AirspaceVolume` of
 * `theAirspaceVolume`. An extension keeps its name, which nothing else tells.
 */
export function heldIn(property: Shape): Shape | undefined {
  const [entry, ...more] = Object.entries(property);
  if (entry === undefined || more.length > 0) {
    return undefined;
  }
  const [name, held] = entry;
  return /^[A-Z]/.test(name) && !name.endsWith("Extension") && isShape(held) ? held : undefined;
}

/**
 * The properties of `slice`, and the geometries that are in it, in their order.
 *
 * - An element that is alone in its property is there in its place.
 * - `{ value }` is the value. With a `uom` or another attribute it stays an object.
 * - In the place of a geometry is what it has beside its positions, such as `elevation`.
 */
export function propertiesOf(slice: Shape): {
  readonly properties: Shape;
  readonly geometries: readonly FoundGeometry[];
} {
  const geometries: FoundGeometry[] = [];

  function valueOf(value: unknown, path: string): unknown {
    if (Array.isArray(value)) {
      return value.map((item, index) => valueOf(item, `${path}[${index}]`));
    }
    if (!isShape(value)) {
      return value;
    }
    const geometry = geometryIn(value);
    if (geometry !== undefined) {
      geometries.push({ path, geometry });
      const rest = Object.entries(geometry).filter(([name]) => !OF_GEOMETRY.has(name));
      return objectOf(Object.fromEntries(rest), path);
    }
    if ("value" in value && Object.keys(value).length === 1) {
      return value.value;
    }
    const held = heldIn(value);
    return held === undefined ? objectOf(value, path) : valueOf(held, path);
  }

  function objectOf(object: Shape, path: string): Shape {
    const prefix = path === "" ? "" : `${path}.`;
    return Object.fromEntries(
      Object.entries(object).map(([name, value]) => [name, valueOf(value, `${prefix}${name}`)]),
    );
  }

  return { properties: objectOf(slice, ""), geometries };
}
