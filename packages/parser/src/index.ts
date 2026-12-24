/**
 * Public API entry point for @aixm-ts/parser: reads and writes a message of any
 * supported version. Re-exports only.
 */
export { buildAixm } from "./internal/build.js";
export { parseAixm } from "./internal/parse.js";
export { detectAixmVersion } from "./internal/version.js";
export type { Aixm511Document, Aixm52Document, AixmDocument, AixmVersion } from "./types.js";
