/** The times of GML that a time slice has, as milliseconds since 1970. */
import type { AixmTimeSlice } from "../types.js";

/** From `begin`, and up to but without `end`. An instant has the same `begin` and `end`. */
export interface Interval {
  readonly begin: number;
  readonly end: number;
}

type ValidTime = AixmTimeSlice["validTime"];
type Period = Extract<
  NonNullable<ValidTime["AbstractTimePrimitive"]>,
  { readonly kind: "TimePeriod" }
>;
type Position = NonNullable<Period["beginPosition"]>;

const DATE = /^\d{4}(?:-\d\d(?:-\d\d(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?)?)?)?$/;

/** `text` as a time, in UTC when it does not say. `undefined` when it is none. */
function timeOf(text: string): number | undefined {
  const match = DATE.exec(text);
  const isLocal = text.includes("T") && match?.[1] === undefined;
  const time = match === null ? Number.NaN : Date.parse(isLocal ? `${text}Z` : text);
  return Number.isNaN(time) ? undefined : time;
}

/** The time of `position`, or `open` when it is not known. Throws a `RangeError` when it cannot be read. */
function positionTime(position: Position | undefined, open: number): number {
  const text = position?.value.trim() ?? "";
  const indeterminate = position?.indeterminatePosition;
  if (text === "" || indeterminate === "unknown" || indeterminate === "now") {
    return open;
  }
  const time = timeOf(text);
  if (time === undefined) {
    throw new RangeError(`cannot read the time "${text}"`);
  }
  return time;
}

/**
 * When a time slice is valid, or `undefined` when it never is: a correction without
 * a time cancels it. Throws a `RangeError` when the time cannot be read.
 */
export function intervalOf({ AbstractTimePrimitive: time, href }: ValidTime): Interval | undefined {
  if (time === undefined) {
    if (href !== undefined) {
      throw new RangeError(`does not follow the link "${href}" to a time`);
    }
    return undefined;
  }
  if (time.kind === "TimePeriod") {
    return {
      begin: positionTime(
        time.beginPosition ?? time.begin?.TimeInstant?.timePosition,
        Number.NEGATIVE_INFINITY,
      ),
      end: positionTime(
        time.endPosition ?? time.end?.TimeInstant?.timePosition,
        Number.POSITIVE_INFINITY,
      ),
    };
  }
  if (time.kind === "TimeInstant") {
    const instant = positionTime(time.timePosition, Number.NaN);
    return { begin: instant, end: instant };
  }
  throw new RangeError(`does not read the time of a <${time.kind}>`);
}

export const isWithin = (time: number, { begin, end }: Interval): boolean =>
  time === begin || (time > begin && time < end);
