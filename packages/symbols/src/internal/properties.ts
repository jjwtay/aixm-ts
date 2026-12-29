/** Reads the properties of features, which can be missing, `null`, or not as expected. */

type Bag = Readonly<Record<string, unknown>>;

const isBag = (value: unknown): value is Bag => typeof value === "object" && value !== null;

/** A property that an object has itself. */
export const property = (value: unknown, name: string): unknown =>
  isBag(value) && Object.hasOwn(value, name) ? value[name] : undefined;

/** The text of a property, also when its value has attributes such as `uom`. */
export function textOf(value: unknown, name: string): string | undefined {
  const own = property(value, name);
  const text = isBag(own) ? property(own, "value") : own;
  return (typeof text === "string" && text.trim() !== "") || typeof text === "number"
    ? String(text).trim()
    : undefined;
}

export function numberOf(value: unknown, name: string): number | undefined {
  const number = Number(textOf(value, name) ?? Number.NaN);
  return Number.isFinite(number) ? number : undefined;
}

export const isYes = (value: unknown, name: string): boolean => textOf(value, name) === "YES";

/** The entries of a list that are not `null`. */
export function listOf(value: unknown, name: string): readonly unknown[] {
  const list = property(value, name);
  return Array.isArray(list) ? list.filter((one) => one !== null) : [];
}

/** What is at a path such as `part[0].horizontalProjection_location`. */
export const at = (value: unknown, path: string): unknown =>
  path.split(/[.[\]]+/).reduce((held, name) => (name === "" ? held : property(held, name)), value);

/** The path to what has the geometry in it: `part[0]` of `part[0].horizontalProjection_location`. */
export const parentOf = (path: string): string => path.slice(0, Math.max(0, path.lastIndexOf(".")));
