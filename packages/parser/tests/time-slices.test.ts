import type { AirportHeliportTimeSliceType } from "@aixm-ts/aixm511";
import type { AIXMBasicMessage as AIXMBasicMessage52 } from "@aixm-ts/aixm52";
import { describe, expect, expectTypeOf, it } from "vitest";

import { timeSlicesAt } from "../src/index.js";
import {
  airportsOf,
  airportXml,
  from,
  messageOf,
  OPEN,
  period,
  type SliceXml,
  to,
} from "./messages.js";

const UUID = "9e51668f-bf8a-4f5b-ba6e-27087972b9b8";
const featuresWith = (...slices: readonly SliceXml[]) =>
  airportsOf(messageOf(airportXml(UUID, ...slices)));
/** The names of the slices at `date`: that of the baseline, then those of the deltas. */
function namesAt(date: string, ...slices: readonly SliceXml[]) {
  const { baseline, tempDeltas } = timeSlicesAt(featuresWith(...slices), new Date(date));
  return [baseline, ...tempDeltas].map((slice) => slice?.name?.value);
}

describe("timeSlicesAt", () => {
  const year = {
    time: period(from("2020-01-01T00:00:00Z"), to("2021-01-01T00:00:00Z")),
    name: "a",
  };

  it("gives the baseline that is valid, with the end excluded", () => {
    expect(namesAt("2019-12-31T23:59:59Z", year)).toEqual([undefined]);
    expect(namesAt("2020-01-01T00:00:00Z", year)).toEqual(["a"]);
    expect(namesAt("2020-12-31T23:59:59Z", year)).toEqual(["a"]);
    expect(namesAt("2021-01-01T00:00:00Z", year)).toEqual([undefined]);
  });

  it("gives the type of the slices of the feature", () => {
    const [airport] = featuresWith(year);
    if (airport !== undefined) {
      const slices = timeSlicesAt(airport, new Date("2020-06-01"));
      expect(slices.baseline?.name?.value).toBe("a");
      expectTypeOf(slices.baseline).toEqualTypeOf<AirportHeliportTimeSliceType | undefined>();
      expectTypeOf(slices.tempDeltas).toEqualTypeOf<readonly AirportHeliportTimeSliceType[]>();
    }
    type Feature52 = NonNullable<AIXMBasicMessage52["hasMember"][number]["AbstractAIXMFeature"]>;
    expectTypeOf(timeSlicesAt<Feature52>).toBeCallableWith([], new Date());
  });

  it("ends an open baseline where the next one begins", () => {
    const slices = [
      { sequence: 1, time: period(from("2020-01-01"), OPEN), name: "first" },
      { sequence: 2, time: period(from("2021-01-01"), OPEN), name: "second" },
    ];
    expect(namesAt("2020-06-01", ...slices)).toEqual(["first"]);
    expect(namesAt("2022-01-01", ...slices)).toEqual(["second"]);
    expect(namesAt("2022-01-01", ...slices.toReversed())).toEqual(["second"]);
  });

  it("gives the temporary deltas on top, the earliest first", () => {
    const delta = {
      interpretation: "TEMPDELTA",
      time: period(from("2020-03-01"), to("2020-04-01")),
    };
    const early = {
      interpretation: "TEMPDELTA",
      time: period(from("2020-02-01"), to("2020-05-01")),
    };
    const slices = [
      { ...delta, sequence: 1, name: "late" },
      { ...early, sequence: 2, name: "early" },
      year,
    ];
    expect(namesAt("2020-03-15", ...slices)).toEqual(["a", "early", "late"]);
    expect(namesAt("2020-04-15", ...slices)).toEqual(["a", "early"]);
  });

  it("leaves out snapshots and permanent deltas", () => {
    const others = ["SNAPSHOT", "PERMDELTA"].map((interpretation) => ({
      ...year,
      interpretation,
      name: interpretation,
    }));
    expect(namesAt("2020-06-01", ...others, year)).toEqual(["a"]);
  });

  it("uses the last correction only, also when it is no longer valid", () => {
    const wrong = { ...year, sequence: 1, correction: 0, name: "wrong" };
    const right = { sequence: 1, correction: 1, name: "right" };
    const shorter = { ...right, time: period(from("2020-01-01"), to("2020-02-01")) };
    expect(namesAt("2020-01-15", wrong, shorter)).toEqual(["right"]);
    expect(namesAt("2020-06-01", wrong, shorter)).toEqual([undefined]);
  });

  it("does not correct a delta with a baseline of the same number", () => {
    const delta = { ...year, interpretation: "TEMPDELTA", sequence: 1, name: "delta" };
    expect(namesAt("2020-06-01", { ...year, sequence: 1, correction: 1 }, delta)).toEqual([
      "a",
      "delta",
    ]);
  });

  it("leaves out what a correction cancels", () => {
    const cancelled = {
      sequence: 1,
      correction: 1,
      time: '<gml:validTime nilReason="inapplicable"/>',
      name: "cancelled",
    };
    expect(namesAt("2020-06-01", { ...year, sequence: 1 }, cancelled)).toEqual([undefined]);
  });

  it("takes several features, for one whose slices are in several members", () => {
    const later = { time: period(from("2021-01-01"), OPEN), name: "b" };
    const features = airportsOf(messageOf(airportXml(UUID, year), airportXml(UUID, later)));
    expect(timeSlicesAt(features, new Date("2022-01-01")).baseline?.name?.value).toBe("b");
  });

  it("reads a time without a zone as UTC, and an instant as a moment", () => {
    const local = { time: period(from("2020-01-01T12:00:00"), OPEN), name: "local" };
    expect(namesAt("2020-01-01T11:59:59Z", local)).toEqual([undefined]);
    expect(namesAt("2020-01-01T12:00:00Z", local)).toEqual(["local"]);
    const instant = {
      time: '<gml:validTime><gml:TimeInstant gml:id="i"><gml:timePosition>2020-01-01T12:00:00Z</gml:timePosition></gml:TimeInstant></gml:validTime>',
      name: "instant",
    };
    expect(namesAt("2020-01-01T12:00:00Z", instant)).toEqual(["instant"]);
    expect(namesAt("2020-01-01T12:00:01Z", instant)).toEqual([undefined]);
  });

  it("takes an end that is unknown as open, whatever date it has", () => {
    const end = '<gml:endPosition indeterminatePosition="unknown">2020-02-01</gml:endPosition>';
    expect(namesAt("2022-01-01", { time: period(from("2020-01-01"), end), name: "a" })).toEqual([
      "a",
    ]);
  });

  it("throws on a time that it cannot read, and does not guess", () => {
    const typo = { time: period(from("20010-11-01T00:00:00Z"), OPEN), name: "typo" };
    expect(() => namesAt("2022-01-01", typo)).toThrow(RangeError);
    expect(() => namesAt("2022-01-01", typo)).toThrow(/"typo".*20010-11-01/);
    const linked = {
      time: '<gml:validTime xmlns:x="http://www.w3.org/1999/xlink" x:href="#t"/>',
      name: "linked",
    };
    expect(() => namesAt("2022-01-01", linked)).toThrow(/"linked".*#t/);
    expect(() => namesAt("nonsense", year)).toThrow(RangeError);
  });
});
