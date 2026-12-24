/**
 * Geometries, whatever their type. The parser has checked them against the schema,
 * and those of AIXM and of GML have the same structure.
 */

/** An object of a parsed message. */
export type Shape = Readonly<Record<string, unknown>>;

export function isShape(value: unknown): value is Shape {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The geometries of AIXM, with those of GML that they extend. */
const GML_KINDS: ReadonlyMap<string, string> = new Map([
  ["aixm:Point", "Point"],
  ["aixm:Curve", "Curve"],
  ["aixm:Surface", "Surface"],
  ["ElevatedPoint", "Point"],
  ["ElevatedCurve", "Curve"],
  ["ElevatedSurface", "Surface"],
]);

/** The properties that have a geometry in them. */
const HOLDERS = [
  "Point",
  "Curve",
  "Surface",
  "ElevatedPoint",
  "ElevatedCurve",
  "ElevatedSurface",
] as const;

/** The name in GML of a geometry with this `kind`. */
export const gmlKind = (kind: string): string => GML_KINDS.get(kind) ?? kind;

/** The geometry in a property such as `ARP`, always with its `kind`. */
export function geometryIn(property: Shape): Shape | undefined {
  for (const name of HOLDERS) {
    const held = property[name];
    if (isShape(held)) {
      return { kind: name, ...held };
    }
  }
  return undefined;
}

export const stringOf = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;
