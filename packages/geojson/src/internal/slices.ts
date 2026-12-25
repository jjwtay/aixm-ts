/** Which time slices of a message are converted: each of them, or the states at a date. */
import { stateAt, timeSlicesAt } from "@aixm-ts/parser/features";

import type { AixmFeature, AixmMessage, ToGeoJsonReport } from "../types.js";
import { heldIn } from "./properties.js";
import { isShape, type Shape } from "./shape.js";

/** A feature, and the path to its member of the message. */
export interface Member {
  readonly feature: AixmFeature;
  readonly path: string;
}

/** A time slice to convert. */
export interface Slice {
  readonly shape: Shape;
  /** Where the message has the property `name` of it: the path to a time slice, in its feature. */
  readonly placeOf: (name: string) => Member;
  /** The names of the properties that are temporary, for the state at a date. */
  readonly changes: readonly string[];
}

/** Each time slice of `member`. */
export function everySlice({ feature, path }: Member): Slice[] {
  const properties: readonly object[] = feature.timeSlice;
  return properties.map((property, index) => {
    const place = { feature, path: `${path}.timeSlice[${index}]` };
    const shape = isShape(property) ? (heldIn(property) ?? property) : {};
    return { shape, placeOf: () => place, changes: [] };
  });
}

/**
 * The features of `message` by the index of the member that they are at. With
 * `together`, the members with time slices of one feature are at the first of them.
 */
export function membersOf(
  message: AixmMessage,
  together: boolean,
): ReadonlyMap<number, readonly Member[]> {
  const found = new Map<number, Member[]>();
  const byFeature = new Map<string, Member[]>();
  for (const [index, { AbstractAIXMFeature: feature }] of message.hasMember.entries()) {
    if (feature === undefined) {
      continue;
    }
    const member = { feature, path: `hasMember[${index}]` };
    const uuid = feature.identifier?.value.trim().toLowerCase();
    const key = together && uuid !== undefined ? `${feature.kind} ${uuid}` : member.path;
    const same = byFeature.get(key);
    if (same === undefined) {
      const members = [member];
      byFeature.set(key, members);
      found.set(index, members);
    } else {
      same.push(member);
    }
  }
  return found;
}

/** Where `slice` is, one of a feature of `members`. */
function placeIn(members: readonly Member[], slice: object): Member | undefined {
  for (const { feature, path } of members) {
    const properties: readonly object[] = feature.timeSlice;
    const index = properties.findIndex((property) => Object.values(property).includes(slice));
    if (index !== -1) {
      return { feature, path: `${path}.timeSlice[${index}]` };
    }
  }
  return undefined;
}

/**
 * The state at `date` of the feature that `members` have, or none without a baseline.
 * Throws a `RangeError` when the time of a time slice cannot be read.
 */
export function stateSlice(
  members: readonly [Member, ...Member[]],
  date: Date,
  report: (report: ToGeoJsonReport) => void,
): Slice[] {
  const [first] = members;
  const features = members.map(({ feature }) => feature);
  const { state, changes, pendingChanges } = stateAt(features, date);
  if (state === undefined) {
    const message = `no baseline is valid at ${date.toISOString()}: the feature is left out`;
    report({ ...first, message });
    return [];
  }
  for (const delta of pendingChanges) {
    const message = "a permanent change is newer than the baseline, and left out";
    report({ ...(placeIn(members, delta) ?? first), message });
  }
  const { baseline } = timeSlicesAt(features, date);
  const basePlace = (baseline && placeIn(members, baseline)) ?? first;
  // The last change of a property is the one that is in the state.
  const places = new Map(
    changes.map(({ property, delta }) => [property as string, placeIn(members, delta) ?? first]),
  );
  return [
    {
      shape: { ...state },
      placeOf: (name) => places.get(name) ?? basePlace,
      changes: [...places.keys()],
    },
  ];
}
