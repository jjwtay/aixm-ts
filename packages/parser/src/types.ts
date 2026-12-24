import type { AIXMBasicMessage } from "@aixm-ts/aixm511";
import type { AIXMBasicMessage as AIXMBasicMessage52 } from "@aixm-ts/aixm52";

/** A version of AIXM that `parseAixm` reads. Later versions of this package can add some. */
export type AixmVersion = "5.1" | "5.1.1" | "5.2";

/** A message in the types of AIXM 5.1.1, read from AIXM 5.1.1 or 5.1. */
export interface Aixm511Document {
  /** The version of the types, and the one that `buildAixm` writes. */
  readonly version: "5.1.1";
  /** The message, as `parseAIXMBasicMessage` of `@aixm-ts/parser/aixm511` returns it. */
  readonly message: AIXMBasicMessage;
}

/** A message of AIXM 5.2. */
export interface Aixm52Document {
  /** The version of the types, and the one that `buildAixm` writes. */
  readonly version: "5.2";
  /** The message, as `parseAIXMBasicMessage` of `@aixm-ts/parser/aixm52` returns it. */
  readonly message: AIXMBasicMessage52;
}

/**
 * A message with the version of its types. Compare `version` to narrow `message`
 * to those types.
 */
export type AixmDocument = Aixm511Document | Aixm52Document;

/** A message of any version, as {@link AixmDocument} has it. */
export type AixmMessage = AixmDocument["message"];

/** A feature of a message, such as an `AirportHeliport`. Compare `kind` to tell which. */
export type AixmFeature = NonNullable<AixmMessage["hasMember"][number]["AbstractAIXMFeature"]>;

/** The time slices of the feature `F`: `AirportHeliportTimeSliceType` for an `AirportHeliport`. */
export type AixmTimeSlice<F extends AixmFeature = AixmFeature> = F extends {
  readonly timeSlice: readonly (infer Property)[];
}
  ? Extract<Property[keyof Property], { readonly interpretation: string }>
  : never;
