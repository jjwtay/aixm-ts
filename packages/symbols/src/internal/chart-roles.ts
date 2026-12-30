import type { ChartFeature, ChartRole } from "../types.js";
import { linked } from "./links.js";
import { isYes, listOf, property, textOf } from "./properties.js";

function roleAt(end: unknown): ChartRole {
  const reporting = textOf(end, "reportingATC");
  return {
    ...((reporting === "COMPULSORY" || reporting === "ON_REQUEST") && { reporting }),
    ...(isYes(end, "flyOver") && { isFlyOver: true }),
    ...(isYes(end, "waypoint") && { isWaypoint: true }),
  };
}

/** What either says. A compulsory report counts more than one on request. */
function both(one: ChartRole, other: ChartRole): ChartRole {
  const isCompulsory = [one, other].some(({ reporting }) => reporting === "COMPULSORY");
  return { ...one, ...other, ...(isCompulsory && { reporting: "COMPULSORY" }) };
}

/**
 * Finds out what points are for the routes over them. In AIXM a point does not say itself whether
 * reports are compulsory there: the segments of routes that begin or end at it do.
 *
 * It also finds the equipment of navaids. A `Navaid` such as a VOR/DME and its `VOR` and `DME` are
 * features of their own at the same place, so draw only the first.
 *
 * @param features - The properties of all features of the map, as `toGeoJson` of `@aixm-ts/geojson`
 * gives them.
 * @returns The roles by the `@identifier` of the features, in lower case. A feature without one, as
 * in the files of the FAA, has `#` and its `@id` instead. A `gml:id` is of one file only, so give
 * the features of one file at a time then. A point that is compulsory for one route is compulsory.
 *
 * @example
 * ```ts
 * import { chartRoles, chartSymbol } from "@aixm-ts/symbols";
 *
 * const roles = chartRoles(geojson.features.map(({ properties }) => properties));
 * for (const { properties } of geojson.features) {
 *   const key = properties["@identifier"]?.toLowerCase() ?? `#${properties["@id"]}`;
 *   const role = roles.get(key) ?? {};
 *   const symbol = role.isEquipment ? undefined : chartSymbol(properties, { role });
 * }
 * ```
 */
export function chartRoles(features: Iterable<ChartFeature>): ReadonlyMap<string, ChartRole> {
  const roles = new Map<string, ChartRole>();
  /** The identifiers of the features that have one, by `#` and their `gml:id`. */
  const identifiers = new Map<string, string>();
  function add(identifier: string | undefined, role: ChartRole): void {
    if (identifier !== undefined) {
      roles.set(identifier, both(roles.get(identifier) ?? {}, role));
    }
  }
  for (const feature of features) {
    const id = textOf(feature, "@id");
    const identifier = textOf(feature, "@identifier");
    if (id !== undefined && identifier !== undefined) {
      identifiers.set(`#${id}`, identifier.toLowerCase());
    }
    if (feature["@type"] === "RouteSegment") {
      for (const end of [property(feature, "start"), property(feature, "end")]) {
        const role = roleAt(end);
        add(linked(end, "pointChoice_fixDesignatedPoint"), role);
        add(linked(end, "pointChoice_navaidSystem"), role);
      }
    } else if (feature["@type"] === "Navaid") {
      for (const component of listOf(feature, "navaidEquipment")) {
        add(linked(component, "theNavaidEquipment"), { isEquipment: true });
      }
    }
  }
  for (const [key, identifier] of identifiers) {
    const role = roles.get(key);
    if (role !== undefined) {
      roles.delete(key);
      add(identifier, role);
    }
  }
  return roles;
}
