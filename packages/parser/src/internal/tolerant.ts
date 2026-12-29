import type { XmlReadOptions } from "@xmlez/adapter";

/**
 * The options of the caller, with what a message is read with by default. An option
 * that is `undefined` counts as not given.
 */
export function tolerant(options: XmlReadOptions): XmlReadOptions {
  return {
    ...options,
    unknownMembers: options.unknownMembers ?? "leaveOut",
    emptyScalars: options.emptyScalars ?? "absent",
  };
}
