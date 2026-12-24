import type { XmlAdapter, XmlWriteOptions } from "@xmlez/adapter";

import { buildAIXMBasicMessage } from "../generated/aixm511.xml.js";
import { buildAIXMBasicMessage as buildAIXMBasicMessage52 } from "../generated/aixm52.xml.js";
import type { AixmDocument } from "../types.js";

/**
 * Builds an AIXM message, in the version of the document. A message that
 * {@link parseAixm} read from AIXM 5.1 is written as 5.1.1.
 *
 * @param document - The message and its version, as {@link parseAixm} returns them.
 * @param adapter - Writes the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - The prefixes to write: the `XmlWriteOptions` of `@xmlez/adapter`.
 * @returns The XML, without an XML declaration.
 *
 * @example
 * ```ts
 * const xml = buildAixm({ version: "5.1.1", message }, fastXmlParserAdapter);
 * ```
 */
export function buildAixm(
  document: AixmDocument,
  adapter: XmlAdapter,
  options: XmlWriteOptions = {},
): string {
  return document.version === "5.2"
    ? buildAIXMBasicMessage52(document.message, adapter, options)
    : buildAIXMBasicMessage(document.message, adapter, options);
}
