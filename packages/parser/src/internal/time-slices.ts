import type { AixmFeature, AixmTimeSlice } from "../types.js";
import { type Interval, intervalOf, isWithin } from "./time.js";

/** The time slices of a feature that are valid at a moment, as {@link timeSlicesAt} returns them. */
export interface ValidTimeSlices<S> {
  /** What the feature is, without what is temporary. `undefined` when there is no baseline then. */
  readonly baseline: S | undefined;
  /** What is different for a time, the earliest first. Each has only the properties that change. */
  readonly tempDeltas: readonly S[];
}

/** A time slice, and when it is valid. */
export interface Found<S> {
  readonly slice: S;
  readonly interval: Interval;
}

function isSliceOf<F extends AixmFeature>(value: unknown): value is AixmTimeSlice<F> {
  return typeof value === "object" && value !== null && "interpretation" in value;
}

/** The time slices of `feature`, without the properties that they are in. */
function slicesOf<F extends AixmFeature>(feature: F): AixmTimeSlice<F>[] {
  const properties: readonly object[] = feature.timeSlice;
  return properties.flatMap((property) => Object.values(property).filter(isSliceOf<F>));
}

/** `slices` without those that a later one corrects: one with the same number and interpretation. */
function withoutCorrected<S extends AixmTimeSlice>(slices: readonly S[]): S[] {
  const last = new Map<string, number>();
  const keyOf = (slice: S) => `${slice.interpretation} ${slice.sequenceNumber}`;
  for (const slice of slices) {
    last.set(keyOf(slice), Math.max(last.get(keyOf(slice)) ?? 0, slice.correctionNumber ?? 0));
  }
  return slices.filter(
    (slice) =>
      slice.sequenceNumber === undefined ||
      (slice.correctionNumber ?? 0) === last.get(keyOf(slice)),
  );
}

function intervalIn(slice: AixmTimeSlice): Interval | undefined {
  try {
    return intervalOf(slice.validTime);
  } catch (error) {
    throw error instanceof RangeError
      ? new RangeError(`the validTime of time slice "${slice.id}": ${error.message}`, {
          cause: error,
        })
      : error;
  }
}

const byBegin = (a: Found<AixmTimeSlice>, b: Found<AixmTimeSlice>): number =>
  a.interval.begin === b.interval.begin
    ? (a.slice.sequenceNumber ?? 0) - (b.slice.sequenceNumber ?? 0)
    : a.interval.begin - b.interval.begin;

/** Those of `features` with an interpretation that counts, without corrected and cancelled ones. */
export function foundSlices<F extends AixmFeature>(
  features: F | readonly F[],
  interpretations: readonly AixmTimeSlice["interpretation"][],
): Found<AixmTimeSlice<F>>[] {
  const all: readonly F[] = "kind" in features ? [features] : features;
  return withoutCorrected(all.flatMap((feature) => slicesOf(feature)))
    .filter(({ interpretation }) => interpretations.includes(interpretation))
    .flatMap((slice): Found<AixmTimeSlice<F>>[] => {
      const interval = intervalIn(slice);
      return interval === undefined ? [] : [{ slice, interval }];
    })
    .toSorted(byBegin);
}

/**
 * Finds the time slices of a feature that are valid at a moment: its baseline, and
 * the temporary changes to it, such as those of a digital NOTAM.
 *
 * - Of the baselines that have begun and not ended, it is the one that began last.
 *   Most files leave the end of a baseline open, also when there is a next one.
 * - Of a time slice and its corrections, only the last correction counts. One
 *   without a `validTime` cancels it.
 * - A time slice is valid from its begin up to its end, without the end itself. A
 *   date is its midnight, and a time without a zone is in UTC.
 * - The deltas are not merged into the baseline: {@link stateAt} does that. Snapshots and permanent deltas are
 *   left out: a permanent delta comes with a baseline that has the change.
 *
 * @param features - The feature. Give several when the time slices of one feature
 * are in several members, as {@link indexFeatures} finds them.
 * @param date - The moment.
 * @returns The baseline and the temporary deltas.
 * @throws A `RangeError` when `date` is not valid, or the `validTime` of a time slice
 * cannot be read.
 *
 * @example
 * ```ts
 * if (feature?.kind === "AirportHeliport") {
 *   const { baseline, tempDeltas } = timeSlicesAt(feature, new Date());
 *   console.log(baseline?.name?.value, tempDeltas.length);
 * }
 * ```
 */
export function timeSlicesAt<F extends AixmFeature>(
  features: F | readonly F[],
  date: Date,
): ValidTimeSlices<AixmTimeSlice<F>> {
  const time = date.getTime();
  if (Number.isNaN(time)) {
    throw new RangeError("the date is not valid");
  }
  const valid = foundSlices(features, ["BASELINE", "TEMPDELTA"])
    .filter(({ interval }) => isWithin(time, interval))
    .map(({ slice }) => slice);
  return {
    baseline: valid.findLast(({ interpretation }) => interpretation === "BASELINE"),
    tempDeltas: valid.filter(({ interpretation }) => interpretation === "TEMPDELTA"),
  };
}
