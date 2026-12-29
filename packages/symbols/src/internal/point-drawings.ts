/** The symbols of significant points, 121 of Annex 4 of ICAO. */
import type { ChartRole } from "../types.js";
import { type Drawing, joined, polar, polygon, ring } from "./drawing.js";

const TRIANGLE = "M16 8.5 23 20.5H9Z";

const TIPS = [0, 90, 180, 270];
const CIRCLE = ring(5.5);
/** The tips of a star around the circle, each as a triangle. */
const FILLED_TIPS = TIPS.map((degrees) =>
  polygon([polar(5.5, degrees - 38), polar(12, degrees), polar(5.5, degrees + 38)]),
).join("");
/** The same without the side at the circle. */
const OPEN_TIPS = FILLED_TIPS.replaceAll("Z", "");
const STAR = polygon(TIPS.flatMap((degrees) => [polar(12, degrees), polar(6, degrees + 45)]));

/** The ring around what aircraft fly over. */
export const FLY_OVER: Drawing = { thin: ring(14.5) };

export function point({ reporting, isFlyOver, isWaypoint }: ChartRole): Drawing {
  const isCompulsory = reporting === "COMPULSORY";
  if (!isWaypoint) {
    return { lines: TRIANGLE, ...(isCompulsory && { filled: TRIANGLE }) };
  }
  if (isCompulsory) {
    return { filled: STAR };
  }
  return joined(isFlyOver ? { filled: FILLED_TIPS } : { thin: OPEN_TIPS }, { thin: CIRCLE });
}
