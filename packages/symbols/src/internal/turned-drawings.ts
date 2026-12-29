/** Symbols that are turned to a bearing, on a grid of 96 by 96: 108 and 173 of Annex 4 of ICAO. */
import type { Drawing } from "./drawing.js";
import { numberOf, textOf } from "./properties.js";

/** The width and the height of their grid, whose middle lies on the place. */
export const LARGE_GRID = 96;

export interface Turned {
  readonly label: string;
  /** Drawn for north. */
  readonly drawing: Drawing;
  readonly bearing: number;
}

const FULL = 360;
const degrees = (bearing: number): number => ((bearing % FULL) + FULL) % FULL;
const written = (bearing: number): string =>
  `${String(Math.round(degrees(bearing)) || FULL).padStart(3, "0")}°`;

/** The beam of a localizer, from its antenna to where aircraft come from. */
export function localizer(feature: unknown): Turned | undefined {
  const course = numberOf(feature, "trueBearing");
  return course === undefined
    ? undefined
    : {
        label: `localizer, course ${written(course)}`,
        drawing: { lines: "M48 48 42.5 4 48 8 53.5 4ZM48 48V8" },
        bearing: degrees(course + FULL / 2),
      };
}

/** The holding point is on the place, at the end of the way in. */
const HOLDING_RIGHT: Drawing = {
  lines: "M48 76V48A8 8 0 0 1 64 48V76A8 8 0 0 1 48 76",
  filled: "M48 56 44.8 64H51.2ZM64 68 60.8 60H67.2Z",
};
const HOLDING_LEFT: Drawing = {
  lines: "M48 76V48A8 8 0 0 0 32 48V76A8 8 0 0 0 48 76",
  filled: "M48 56 44.8 64H51.2ZM32 68 28.8 60H35.2Z",
};

export function holding(feature: unknown): Turned | undefined {
  const course = numberOf(feature, "inboundCourse");
  const side = textOf(feature, "turnDirection");
  if (course === undefined || (side !== "RIGHT" && side !== "LEFT")) {
    return undefined;
  }
  return {
    label: `holding pattern, inbound ${written(course)}, ${side.toLowerCase()} turns`,
    drawing: side === "RIGHT" ? HOLDING_RIGHT : HOLDING_LEFT,
    bearing: degrees(course),
  };
}
