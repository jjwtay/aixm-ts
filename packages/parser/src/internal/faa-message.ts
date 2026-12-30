/**
 * The files of the FAA, of its NASR subscription: AIXM 5.1 in a message of its own. A
 * `<faa:SubscriberFile>` is an `<AIXMBasicMessage>` whose members are `<faa:Member>`, with a few
 * attributes more.
 */
import {
  createElement,
  getAttributes,
  getChildren,
  replaceElements,
  type XmlDocument,
  type XmlReplacement,
} from "@xmlez/adapter";

const FAA = "http://www.faa.gov/aixm5.1";
const MESSAGE = "http://www.aixm.aero/schema/5.1/message";
/** One that no file has, so that it hides no other. */
const PREFIX = "aixm-ts-message";

const NAMES: Readonly<Record<string, string>> = {
  [`{${FAA}}SubscriberFile`]: "AIXMBasicMessage",
  [`{${FAA}}Member`]: "hasMember",
};

/** The name in an ordinary message of an element of the FAA, or the same name. Both are `{namespace-uri}name`. */
export function ordinaryName(name: string): string {
  return Object.hasOwn(NAMES, name) ? `{${MESSAGE}}${NAMES[name]}` : name;
}

const REPLACEMENTS: Readonly<Record<string, XmlReplacement>> = Object.fromEntries(
  Object.entries(NAMES).map(([full, name]): [string, XmlReplacement] => [
    full,
    (element) =>
      createElement(
        `${PREFIX}:${name}`,
        { ...getAttributes(element), [`xmlns:${PREFIX}`]: MESSAGE },
        getChildren(element),
      ),
  ]),
);

/** A message of the FAA, whose root element is `root`, as an ordinary one. Any other document stays the same. */
export function ordinaryMessage(document: XmlDocument, root: string): XmlDocument {
  return ordinaryName(root) === root ? document : replaceElements(document, REPLACEMENTS);
}
