/**
 * The namespaces of AIXM 5.1 with those of AIXM 5.1.1, to read a message of AIXM
 * 5.1 with the parse functions of 5.1.1. Give them as the read option
 * `namespaceAliases`. Messages of AIXM 5.1.1 are read as without them.
 *
 * AIXM 5.1.1 has every feature and property of AIXM 5.1. It corrects a few codes,
 * such as `VFR_RVMS` to `VFR_RVSM`: these are read as they are written. The build
 * functions write AIXM 5.1.1, whatever was read, and do not correct them.
 *
 * Version 1 of the Event extension needs no alias: it is read in any case.
 *
 * @example
 * ```ts
 * import { aixm51Namespaces, parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";
 * import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
 *
 * const message = parseAIXMBasicMessage(xml, fastXmlParserAdapter, {
 *   namespaceAliases: aixm51Namespaces,
 * });
 * ```
 */
export const aixm51Namespaces: Readonly<Record<string, string>> = {
  "http://www.aixm.aero/schema/5.1": "http://www.aixm.aero/schema/5.1.1",
  "http://www.aixm.aero/schema/5.1/message": "http://www.aixm.aero/schema/5.1.1/message",
};
