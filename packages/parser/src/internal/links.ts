import type { AixmMessage } from "../types.js";

/** What links to a feature: the text of a link, or a property that has one in its `href`. */
export type FeatureLink = string | { readonly href?: string } | null | undefined;

/** The features of a message by their identifiers, as {@link indexFeatures} returns it. */
export interface FeatureIndex<F> {
  /**
   * Finds the features that `link` is to: a UUID, `urn:uuid:` and a UUID, or `#` and
   * a `gml:id`. There is more than one when several members have time slices of the
   * same feature, and none when it is not in the message.
   */
  readonly find: (link: FeatureLink) => readonly F[];
}

/** What is before the UUID. Some files have a dot in the place of a colon, or the `uuid.` of a `gml:id`. */
const BEFORE_UUID = /^#?(?:urn:uuid[:.]|uuid\.)+/i;

/**
 * Indexes the features of a message, to follow the links between them.
 *
 * @param message - The message, as `parseAixm` returns it, or the parse function of
 * an entry point for one version.
 * @returns The index. It does not change when the message does.
 *
 * @example
 * ```ts
 * const index = indexFeatures(message);
 * const [airport] = index.find(runwaySlice.associatedAirportHeliport);
 * if (airport?.kind === "AirportHeliport") {
 *   console.log(timeSlicesAt(airport, new Date()).baseline?.name?.value);
 * }
 * ```
 */
export function indexFeatures<M extends AixmMessage>(
  message: M,
): FeatureIndex<NonNullable<M["hasMember"][number]["AbstractAIXMFeature"]>> {
  type F = NonNullable<M["hasMember"][number]["AbstractAIXMFeature"]>;
  const byKey = new Map<string, F[]>();
  function add(key: string, feature: F): void {
    const features = byKey.get(key);
    if (features === undefined) {
      byKey.set(key, [feature]);
    } else {
      features.push(feature);
    }
  }
  const members: M["hasMember"] = message.hasMember;
  for (const { AbstractAIXMFeature: feature } of members) {
    if (feature !== undefined) {
      add(`#${feature.id}`, feature);
      const uuid = feature.identifier?.value.trim().toLowerCase();
      if (uuid !== undefined) {
        add(uuid, feature);
      }
    }
  }
  return {
    find: (link) => {
      const href = typeof link === "string" ? link : link?.href;
      if (href === undefined) {
        return [];
      }
      return byKey.get(href) ?? byKey.get(href.replace(BEFORE_UUID, "").toLowerCase()) ?? [];
    },
  };
}
