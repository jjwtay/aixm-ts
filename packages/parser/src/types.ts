import type { AIXMBasicMessage } from "@aixm-ts/aixm511";

/** A version of AIXM that `parseAixm` reads. Later versions of this package can add some. */
export type AixmVersion = "5.1" | "5.1.1";

/** A message in the types of AIXM 5.1.1, read from AIXM 5.1.1 or 5.1. */
export interface Aixm511Document {
  /** The version of the types, and the one that `buildAixm` writes. */
  readonly version: "5.1.1";
  /** The message, as `parseAIXMBasicMessage` of `@aixm-ts/parser/aixm511` returns it. */
  readonly message: AIXMBasicMessage;
}

/**
 * A message with the version of its types. Compare `version` to narrow `message`
 * to those types: AIXM 5.2 will be added to this union.
 */
export type AixmDocument = Aixm511Document;
