/**
 * Public API entry point for @aixm-ts/geojson. Re-exports only.
 */
export { CoordinatesError } from "@gml-ts/parser";
export { segmentLine } from "./internal/segment-line.js";
export { toGeoJson } from "./internal/to-geojson.js";
export type {
  AixmFeature,
  AixmMessage,
  AixmProperties,
  ToGeoJsonOptions,
  ToGeoJsonReport,
} from "./types.js";
