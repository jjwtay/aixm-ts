/**
 * Public API entry point for @aixm-ts/parser: reads and writes a message of any
 * supported version, and finds features and time slices in it. Re-exports only.
 */
export { buildAixm } from "./internal/build.js";
export { type FeatureIndex, type FeatureLink, gmlIdOf, indexFeatures } from "./internal/links.js";
export { parseAixm } from "./internal/parse.js";
export { parseAixmStream } from "./internal/parse-stream.js";
export { type FeatureState, type StateChange, stateAt } from "./internal/state.js";
export { timeSlicesAt, type ValidTimeSlices } from "./internal/time-slices.js";
export { detectAixmVersion } from "./internal/version.js";
export type { ParseAixmStreamOptions } from "./stream-types.js";
export type {
  Aixm511Document,
  Aixm52Document,
  AixmDocument,
  AixmFeature,
  AixmMessage,
  AixmTimeSlice,
  AixmVersion,
} from "./types.js";
