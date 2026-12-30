/**
 * Entry point `@aixm-ts/parser/features`: finds features, time slices and states in
 * messages that are parsed already. It loads no parser. Re-exports only.
 */
export { type FeatureIndex, type FeatureLink, gmlIdOf, indexFeatures } from "./internal/links.js";
export { type FeatureState, type StateChange, stateAt } from "./internal/state.js";
export { timeSlicesAt, type ValidTimeSlices } from "./internal/time-slices.js";
export type { AixmFeature, AixmMessage, AixmTimeSlice } from "./types.js";
