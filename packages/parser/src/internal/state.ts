import type { AixmFeature, AixmTimeSlice } from "../types.js";
import { intervalOf } from "./time.js";
import { foundSlices, timeSlicesAt } from "./time-slices.js";

/** What a time slice says about itself, and not about the feature. A delta does not change it. */
const OF_SLICE = [
  "kind",
  "id",
  "validTime",
  "interpretation",
  "sequenceNumber",
  "correctionNumber",
  "timeSliceMetadata",
  "featureLifetime",
] as const;
const IS_OF_SLICE: ReadonlySet<string> = new Set(OF_SLICE);

/** A property that a temporary delta changes. */
export interface StateChange<S> {
  /** The name of the property, such as `availability`. */
  readonly property: S extends unknown
    ? Exclude<Extract<keyof S, string>, (typeof OF_SLICE)[number]>
    : never;
  /** The time slice that changes it. */
  readonly delta: S;
}

/** The state of a feature at a moment, as {@link stateAt} returns it. */
export interface FeatureState<S> {
  /**
   * The baseline with the temporary changes in it, as a time slice with the
   * interpretation `SNAPSHOT`. `undefined` when no baseline is valid then.
   */
  readonly state: S | undefined;
  /**
   * What is temporary, the delta that began first in front. A property that several
   * deltas change is there several times, and the last of them is in `state`.
   */
  readonly changes: readonly StateChange<S>[];
  /**
   * The permanent deltas that are newer than the baseline, the earliest first. They are
   * not in `state`. When there are any, the baseline is out of date: a newer one is missing.
   */
  readonly pendingChanges: readonly S[];
}

type Extension = Readonly<Record<string, unknown>>;

/** Which type of extension it is. That is the `kind` of the element in the property. */
function extensionType(extension: Extension): string {
  return Object.entries(extension)
    .filter(([name]) => name !== "owns")
    .map(([name, held]) => {
      const isElement = typeof held === "object" && held !== null && "kind" in held;
      return isElement ? String(held.kind) : name;
    })
    .join(" ");
}

/** `before` with those of `after` in the place of the ones that have the same type. */
function withExtensions(
  before: readonly Extension[],
  after: readonly Extension[],
): readonly Extension[] {
  const replaced = new Set(after.map(extensionType));
  return [...before.filter((extension) => !replaced.has(extensionType(extension))), ...after];
}

/** The properties that `delta` changes, with their values. */
function changedIn(delta: object): [string, unknown][] {
  return Object.entries(delta).filter(
    ([name, value]) =>
      !IS_OF_SLICE.has(name) &&
      value !== undefined &&
      !(Array.isArray(value) && value.length === 0),
  );
}

function snapshotOf<S extends AixmTimeSlice>(baseline: S, deltas: readonly S[], date: Date): S {
  const { sequenceNumber: _sequence, correctionNumber: _correction, ...kept } = baseline;
  const state: Record<string, unknown> = {
    ...kept,
    interpretation: "SNAPSHOT",
    validTime: {
      AbstractTimePrimitive: {
        kind: "TimeInstant",
        id: baseline.validTime.AbstractTimePrimitive?.id ?? `${baseline.id}.time`,
        timePosition: { value: date.toISOString() },
      },
    },
  };
  for (const [name, value] of deltas.flatMap(changedIn)) {
    state[name] =
      name === "extension"
        ? withExtensions(
            (state.extension ?? []) as readonly Extension[],
            value as readonly Extension[],
          )
        : value;
  }
  // The properties are those of slices of the same feature, so they fit its type.
  return state as unknown as S;
}

/**
 * Finds the state of a feature at a moment: its baseline, with the temporary changes
 * to it, such as those of a digital NOTAM, in the place of what they change.
 *
 * It goes by the Temporality Concept 1.1 of AIXM:
 *
 * - A delta replaces a property as a whole, also a list or an object. So the notes of
 *   a delta, in `annotation`, take the place of all notes of the baseline.
 * - What a delta takes away is `null`, or `[null]` for a list.
 * - Of the extensions, those of the same type are replaced.
 * - When two deltas change the same property, which AIXM does not allow, the one that
 *   began last counts.
 * - Permanent deltas are not applied, since a new baseline comes with them. Those that
 *   the baseline does not have yet are in `pendingChanges`.
 * - Schedules, such as the `timeInterval` of an `availability`, are not evaluated.
 *
 * Which time slices are valid is as {@link timeSlicesAt} says. The features stay as they
 * are. The state has the `gml:id`s of the baseline, so do not write both in one message.
 *
 * @param features - The feature. Give several when its time slices are in several
 * members or messages: a digital NOTAM often comes without the baseline.
 * @param date - The moment.
 * @returns The state, and what is temporary in it.
 * @throws A `RangeError` when `date` is not valid, or the `validTime` of a time slice
 * cannot be read.
 *
 * @example
 * ```ts
 * if (feature?.kind === "AirportHeliport") {
 *   const { state, changes } = stateAt(feature, new Date());
 *   console.log(state?.name?.value, changes.map(({ property }) => property));
 * }
 * ```
 */
export function stateAt<F extends AixmFeature>(
  features: F | readonly F[],
  date: Date,
): FeatureState<AixmTimeSlice<F>> {
  type Slice = AixmTimeSlice<F>;
  const { baseline, tempDeltas } = timeSlicesAt(features, date);
  const begin =
    baseline === undefined ? undefined : intervalOf((baseline as AixmTimeSlice).validTime)?.begin;
  return {
    state: baseline === undefined ? undefined : snapshotOf<Slice>(baseline, tempDeltas, date),
    changes: tempDeltas.flatMap((delta) =>
      changedIn(delta).map(([property]) => ({ property, delta }) as StateChange<Slice>),
    ),
    pendingChanges: foundSlices(features, ["PERMDELTA"])
      .filter(
        ({ interval }) =>
          interval.begin <= date.getTime() && interval.begin > (begin ?? Number.NEGATIVE_INFINITY),
      )
      .map(({ slice }) => slice),
  };
}
