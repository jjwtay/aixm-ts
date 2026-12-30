import type { AixmMessage } from "../types.js";

/** What links to a feature: the text of a link, or a property that has one in its `href`. */
export type FeatureLink = string | { readonly href?: string } | null | undefined;

/** The features of a message by their identifiers, as {@link indexFeatures} returns it. */
export interface FeatureIndex<F> {
  /**
   * Finds the features that `link` is to: a UUID, `urn:uuid:` and a UUID, `#` and a
   * `gml:id`, or a path to a `gml:id` as {@link gmlIdOf} reads it. There is more than one
   * when several members have time slices of the same feature, and none when it is not in
   * the message.
   */
  readonly find: (link: FeatureLink) => readonly F[];
}

/** What is before the UUID. Some files have a dot in the place of a colon, or the `uuid.` of a `gml:id`. */
const BEFORE_UUID = /^#?(?:urn:uuid[:.]|uuid\.)+/i;

/** A path to an element by its `gml:id`, once it is decoded. */
const PATH_TO_ID = /^#\/.*\[\s*@gml:id\s*=\s*(?<quote>["'])(?<id>[^"']*)\k<quote>\s*\]$/s;

const hrefOf = (link: FeatureLink): string | undefined =>
  typeof link === "string" ? link : link?.href;

function decoded(href: string): string {
  try {
    return decodeURIComponent(href);
  } catch {
    // It has a % that encodes nothing.
    return href;
  }
}

/**
 * Finds the `gml:id` that a link within its file leads to. That is what follows the `#`, or
 * what a path ends with, as the files of the FAA have it:
 *
 * ```text
 * #RWY_0002643
 * #/faa:SubscriberFile/faa:Member/aixm:Runway%5B@gml:id ='RWY_0002643'%5D
 * ```
 *
 * {@link indexFeatures} follows both. Use this to follow the links yourself, such as over the
 * pieces of {@link parseAixmStream}. A `gml:id` is of one file only: another file can have the
 * same for something else.
 *
 * @param link - The link, or the property that has it.
 * @returns The `gml:id`, or `undefined` for any other link, such as one to a UUID or to
 * another file.
 */
export function gmlIdOf(link: FeatureLink): string | undefined {
  const href = hrefOf(link);
  if (href?.startsWith("#/")) {
    return PATH_TO_ID.exec(decoded(href))?.groups?.id;
  }
  return href?.startsWith("#") ? href.slice(1) : undefined;
}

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
      const href = hrefOf(link);
      if (href === undefined) {
        return [];
      }
      const id = gmlIdOf(href);
      return (
        (id === undefined ? undefined : byKey.get(`#${id}`)) ??
        byKey.get(href.replace(BEFORE_UUID, "").toLowerCase()) ??
        []
      );
    },
  };
}
