import { type XmlAdapter, XmlDataError, type XmlReadOptions } from "@xmlez/adapter";

import type { AixmDocument } from "../types.js";
import { aixm51Namespaces } from "./aixm51-namespaces.js";
import { ordinaryMessage } from "./faa-message.js";
import { parseAIXMBasicMessage } from "./parse-message511.js";
import { parseAIXMBasicMessage as parseAIXMBasicMessage52 } from "./parse-message52.js";
import { rootName, versionOf } from "./version.js";

/** The aliases of the caller with those of AIXM 5.1. Aliases are not chained, so one to 5.1 goes on to 5.1.1. */
function withAixm51(aliases: XmlReadOptions["namespaceAliases"] = {}): Record<string, string> {
  const own = Object.entries(aliases).map(([from, to]) => [from, aixm51Namespaces[to] ?? to]);
  return { ...aixm51Namespaces, ...Object.fromEntries(own) };
}

/**
 * Parses an AIXM message, an `<AIXMBasicMessage>`, as the version it is. AIXM 5.2
 * is read into its own types. AIXM 5.1.1 and 5.1 are both read into those of
 * 5.1.1, which has all of 5.1.
 *
 * The files of the FAA, in the AIXM 5.1 of its NASR subscription, have a message of their own,
 * a `<faa:SubscriberFile>`. It is read as an `<AIXMBasicMessage>`, and its `<faa:Member>`
 * as `hasMember`. The paths in errors and reports have these names too. Its attributes, such as
 * `validFrom`, are left out, and `onReport` tells of them.
 *
 * Extensions that the types do not know, and numbers, booleans and codes that are empty,
 * are left out, unless `options` say otherwise. **They are lost when the message is
 * written again**, and only `onReport` tells of them.
 *
 * When the version is known beforehand, `parseAIXMBasicMessage` of
 * `@aixm-ts/parser/aixm511` or `/aixm52` reads it without the code for the other.
 *
 * @param xml - The document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How a document that differs from the schema is read: the
 * `XmlReadOptions` of `@xmlez/adapter`. Here `unknownMembers` is `"leaveOut"` and
 * `emptyScalars` is `"absent"` by default. Give `"error"` for both to reject such a
 * document. Use `onReport` to find out what is left out.
 * @returns The message, with the version of its types.
 * @throws `XmlDataError` from `@xmlez/adapter` when the document is not a message
 * of these versions or does not fit the types, and what the adapter throws when
 * `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseAixm } from "@aixm-ts/parser";
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 *
 * const { message } = parseAixm(xml, fastXmlParserAdapter);
 * for (const { AbstractAIXMFeature: feature } of message.hasMember) {
 *   console.log(feature?.kind, feature?.identifier?.value);
 * }
 * ```
 */
export function parseAixm(
  xml: string,
  adapter: XmlAdapter,
  options: XmlReadOptions = {},
): AixmDocument {
  const document = adapter.parse(xml);
  const root = rootName(document, options.namespaceAliases);
  const version = versionOf(root);
  if (version === undefined) {
    throw new XmlDataError(
      "/",
      `expected an <AIXMBasicMessage> of AIXM 5.1, 5.1.1 or 5.2, got <${root}>`,
    );
  }
  const parsed: XmlAdapter = {
    parse: () => ordinaryMessage(document, root),
    serialize: (value) => adapter.serialize(value),
  };
  if (version === "5.2") {
    return { version, message: parseAIXMBasicMessage52(xml, parsed, options) };
  }
  const namespaceAliases = withAixm51(options.namespaceAliases);
  return {
    version: "5.1.1",
    message: parseAIXMBasicMessage(xml, parsed, { ...options, namespaceAliases }),
  };
}
