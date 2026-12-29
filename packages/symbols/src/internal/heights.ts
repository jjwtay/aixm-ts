/** Writes heights as charts do. */
import { numberOf, property, textOf } from "./properties.js";

const UNITS: ReadonlyMap<string | undefined, string> = new Map([
  ["FT", "ft"],
  ["M", "m"],
  ["KM", "km"],
  ["SM", "m STD"],
]);
const METRES: ReadonlyMap<string | undefined, number> = new Map([
  ["FT", 0.3048],
  ["M", 1],
  ["KM", 1000],
]);
const REFERENCES: ReadonlyMap<string | undefined, string> = new Map([
  ["SFC", "AGL"],
  ["MSL", "MSL"],
  ["STD", "STD"],
  ["W84", "WGS 84"],
]);

const unitOf = (value: unknown, name: string): string | undefined =>
  textOf(property(value, name), "uom");

const written = (value: string, unit: string | undefined): string =>
  [value, UNITS.get(unit) ?? unit?.toLowerCase()].filter(Boolean).join(" ");

/** A height or an elevation, such as `150 m`. */
export function heightText(value: unknown, name: string): string | undefined {
  const text = textOf(value, name);
  return text === undefined ? undefined : written(text, unitOf(value, name));
}

/** A height in metres, or `undefined` when it is no number, or its unit is not known. */
export function metresOf(value: unknown, name: string): number | undefined {
  const number = numberOf(value, name);
  const factor = METRES.get(unitOf(value, name));
  return number === undefined || factor === undefined ? undefined : number * factor;
}

/** A limit of an airspace or a route, such as `FL 245`, `2500 ft MSL`, `GND` or `UNL`. */
export function limitText(value: unknown, name: "upperLimit" | "lowerLimit"): string | undefined {
  const text = textOf(value, name);
  const number = numberOf(value, name);
  if (text === undefined || number === undefined) {
    return text;
  }
  const unit = unitOf(value, name);
  if (unit === "FL") {
    return `FL ${text.padStart(3, "0")}`;
  }
  const reference = textOf(value, `${name}Reference`);
  if (number === 0 && reference === "SFC") {
    return "GND";
  }
  return [written(text, unit), REFERENCES.get(reference)].filter(Boolean).join(" ");
}

/** The upper limit over the lower one, and both as in a sentence. */
export function limitsOf(value: unknown): { readonly text: string; readonly label: string } {
  const [upper, lower] = [limitText(value, "upperLimit"), limitText(value, "lowerLimit")];
  const label =
    upper !== undefined && lower !== undefined
      ? `${lower} to ${upper}`
      : [upper && `up to ${upper}`, lower && `from ${lower}`].find(Boolean);
  return {
    text: [upper, lower].filter((one) => one !== undefined).join("\n"),
    label: label ?? "",
  };
}
