/** The units of the radius and the angles of an arc. */
import { CoordinatesError } from "@gml-ts/parser";

import { isShape } from "./shape.js";

/** Metres, by the names of AIXM and of UCUM in upper case. */
const METRES: ReadonlyMap<string, number> = new Map([
  ["M", 1],
  ["KM", 1000],
  ["CM", 0.01],
  ["FT", 0.3048],
  ["[FT_I]", 0.3048],
  ["MI", 1609.344],
  ["[MI_I]", 1609.344],
  ["NM", 1852],
  ["NMI", 1852],
  ["[NMI_I]", 1852],
]);

const DEGREES: ReadonlyMap<string, number> = new Map([
  ["DEG", 1],
  ["RAD", 180 / Math.PI],
]);

function measureOf(measure: unknown, units: ReadonlyMap<string, number>, name: string): number {
  if (!isShape(measure) || typeof measure.value !== "number") {
    throw new CoordinatesError(`an arc by its centre needs a ${name}`);
  }
  const factor = units.get(String(measure.uom).toUpperCase());
  if (factor === undefined) {
    throw new CoordinatesError(`the unit "${String(measure.uom)}" of the ${name} is not known`);
  }
  return measure.value * factor;
}

export const metresOf = (measure: unknown, name: string): number =>
  measureOf(measure, METRES, name);
export const degreesOf = (measure: unknown, name: string): number =>
  measureOf(measure, DEGREES, name);
