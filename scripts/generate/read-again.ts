/**
 * `@xmlez/xsd` reads a schema twice when one schema imports it and another
 * includes it, and then warns that each of its components is a duplicate. The
 * Event extension of AIXM does this to `AIXM_DataTypes.xsd`.
 *
 * Remove this module when https://github.com/jjwtay/xmlez/issues/41 is fixed.
 */
import type { SchemaWarning } from "./warnings.ts";

/**
 * `warnings` without the duplicates that come from reading a schema again: one
 * of each for every reading after the first. `locations` has the location of
 * every reading. A real duplicate is given more often than that, and is kept.
 */
export function withoutReadAgain(
  warnings: readonly SchemaWarning[],
  locations: readonly string[],
): readonly SchemaWarning[] {
  const dropped = new Map<string, number>();
  return warnings.filter(({ location, message }) => {
    if (!message.startsWith("Duplicate ")) {
      return true;
    }
    const again = locations.filter((other) => other === location).length - 1;
    const key = `${location}\n${message}`;
    const count = dropped.get(key) ?? 0;
    if (count >= again) {
      return true;
    }
    dropped.set(key, count + 1);
    return false;
  });
}
