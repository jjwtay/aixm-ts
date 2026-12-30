/** Links from one feature to another, in the properties of a feature. */
import { property, textOf } from "./properties.js";

/** Some files have a dot in the place of a colon. */
const BEFORE_UUID = /^urn:uuid[:.]/i;

/** A path to an element by its `gml:id`, once it is decoded. `gmlIdOf` of `@aixm-ts/parser` reads the same. */
const PATH_TO_ID = /^#\/.*\[\s*@gml:id\s*=\s*(?<quote>["'])(?<id>[^"']*)\k<quote>\s*\]$/s;

function decoded(href: string): string {
  try {
    return decodeURIComponent(href);
  } catch {
    // It has a % that encodes nothing.
    return href;
  }
}

/** The `gml:id` that a link within its file leads to: after the `#`, or at the end of a path. */
function gmlIdOf(href: string): string | undefined {
  if (href.startsWith("#/")) {
    return PATH_TO_ID.exec(decoded(href))?.groups?.id;
  }
  return href.startsWith("#") ? href.slice(1) : undefined;
}

/**
 * The key of the feature that the property `name` links to: its identifier in lower case, or `#` and
 * its `gml:id`.
 */
export function linked(value: unknown, name: string): string | undefined {
  const href = textOf(property(value, name), "href") ?? "";
  if (BEFORE_UUID.test(href)) {
    return href.replace(BEFORE_UUID, "").toLowerCase();
  }
  const id = gmlIdOf(href);
  return id === undefined ? undefined : `#${id}`;
}
