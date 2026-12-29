import type { AIXMBasicMessage } from "@aixm-ts/aixm511";
import type { XmlAdapter, XmlReadOptions } from "@xmlez/adapter";

import { parseAIXMBasicMessage as parseStrictly } from "../generated/aixm511.xml.js";
import { tolerant } from "./tolerant.js";

/**
 * Parses an AIXM 5.1.1 message, a `<message:AIXMBasicMessage>` document.
 *
 * Unlike the parse functions of single elements, it leaves out extensions that the types
 * do not know, and numbers, booleans and codes that are empty, unless `options` say
 * otherwise. **They are lost when the message is written again**, and only `onReport`
 * tells of them.
 *
 * @param xml - The document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How a document that differs from the schema is read: the
 * `XmlReadOptions` of `@xmlez/adapter`. Here `unknownMembers` is `"leaveOut"` and
 * `emptyScalars` is `"absent"` by default. Give `"error"` for both to reject such a document.
 * @returns The message.
 * @throws `XmlDataError` from `@xmlez/adapter` when the document is not such a message
 * or does not fit the types, and what the adapter throws when `xml` is not well-formed.
 */
export function parseAIXMBasicMessage(
  xml: string,
  adapter: XmlAdapter,
  options: XmlReadOptions = {},
): AIXMBasicMessage {
  return parseStrictly(xml, adapter, tolerant(options));
}
