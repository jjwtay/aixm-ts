/** The symbols of what is on the ground, 143 and 150 to 161 of Annex 4 of ICAO. */
import { HELIPORT } from "./aerodrome-drawings.js";
import { type Drawing, polar, polygon, ring } from "./drawing.js";

const STAR = polygon(
  Array.from({ length: 10 }, (_, index) => polar(index % 2 === 0 ? 11 : 4.6, index * 36 - 90)),
);
const LIGHT: readonly [string, Drawing] = ["light", { filled: ring(3) }];

/** By the name of the feature. */
export const GROUND: ReadonlyMap<string | undefined, readonly [label: string, Drawing]> = new Map([
  ["AeronauticalGroundLight", ["aeronautical ground light", { filled: STAR }]],
  ["AirportHotSpot", ["hot spot", { lines: ring(12) }]],
  ["TouchDownLiftOff", ["helicopter alighting area", HELIPORT]],
  ["ApproachLightingSystem", LIGHT],
  ["ApronLightSystem", LIGHT],
  ["GuidanceLineLightSystem", LIGHT],
  ["RunwayDirectionLightSystem", LIGHT],
  ["RunwayProtectAreaLightSystem", LIGHT],
  ["TaxiHoldingPositionLightSystem", LIGHT],
  ["TaxiwayLightSystem", LIGHT],
  ["TouchDownLiftOffLightSystem", LIGHT],
  ["VisualGlideSlopeIndicator", LIGHT],
  [
    "RunwayVisualRange",
    [
      "runway visual range observation site",
      { lines: "M23 16 11 9.5Q7.5 16 11 22.5Z", filled: ring(1.3, 23, 16) },
    ],
  ],
  [
    "CheckpointVOR",
    ["VOR check-point", { lines: `${ring(5, 18, 16)}M23 16H8`, filled: "M4 16 10 12.8V19.2Z" }],
  ],
]);
