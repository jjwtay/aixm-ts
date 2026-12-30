import {
  getAttributes,
  getTagName,
  type XmlAdapter,
  type XmlDocument,
  type XmlReadOptions,
} from "@xmlez/adapter";

import type { AixmVersion } from "../types.js";
import { ordinaryName } from "./faa-message.js";

type Aliases = NonNullable<XmlReadOptions["namespaceAliases"]>;

const VERSIONS: ReadonlyMap<string, AixmVersion> = new Map([
  ["{http://www.aixm.aero/schema/5.1/message}AIXMBasicMessage", "5.1"],
  ["{http://www.aixm.aero/schema/5.1.1/message}AIXMBasicMessage", "5.1.1"],
  ["{http://www.aixm.aero/schema/5.2/message}AIXMBasicMessage", "5.2"],
]);

/** The name of the root element: `{namespace-uri}name`, or as written when it has no namespace. */
export function rootName([root]: XmlDocument, aliases: Aliases = {}): string {
  const tag = getTagName(root);
  const colon = tag.indexOf(":");
  const declaration = colon === -1 ? "xmlns" : `xmlns:${tag.slice(0, colon)}`;
  const [, uri = ""] =
    Object.entries(getAttributes(root)).find(([name]) => name === declaration) ?? [];
  const namespace = Object.hasOwn(aliases, uri) ? aliases[uri] : uri;
  return namespace ? `{${namespace}}${tag.slice(colon + 1)}` : tag;
}

/** The version of the message whose root element has the name `root`. */
export function versionOf(root: string): AixmVersion | undefined {
  return VERSIONS.get(ordinaryName(root));
}

/**
 * Tells which version of AIXM a message is, by the namespace of its root element,
 * without reading its features. A `<faa:SubscriberFile>` of the FAA is AIXM 5.1.
 *
 * @param xml - The document.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @returns The version, or `undefined` when the document is not a message of a version
 * that {@link parseAixm} reads.
 * @throws What the adapter throws when `xml` is not well-formed.
 */
export function detectAixmVersion(xml: string, adapter: XmlAdapter): AixmVersion | undefined {
  return versionOf(rootName(adapter.parse(xml)));
}
