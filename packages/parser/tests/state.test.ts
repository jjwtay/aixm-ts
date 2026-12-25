import type { AirportHeliportTimeSliceType } from "@aixm-ts/aixm511";
import type { AIXMBasicMessage as AIXMBasicMessage52 } from "@aixm-ts/aixm52";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { buildAixm, parseAixm, stateAt, timeSlicesAt } from "../src/index.js";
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
const JUNE = new Date("2020-06-01T00:00:00Z");
const year = period(from("2020-01-01T00:00:00Z"), to("2021-01-01T00:00:00Z"));
const instant = (time: string) =>
  `<gml:validTime><gml:TimeInstant gml:id="i${time.replaceAll(/\W/g, "")}"><gml:timePosition>${time}</gml:timePosition></gml:TimeInstant></gml:validTime>`;
const NIL = 'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:nil="true"';
const note = (id: string) =>
  `<aixm:annotation><aixm:Note gml:id="${id}"><aixm:propertyName>${id}</aixm:propertyName></aixm:Note></aixm:annotation>`;
const eventExtension = (href: string) =>
  `<aixm:extension><event:AirportHeliportExtension xmlns:event="http://www.aixm.aero/schema/5.1.1/event" gml:id="e${href}"><event:theEvent xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#${href}"/></event:AirportHeliportExtension></aixm:extension>`;
const oldExtension = `<aixm:extension><old:AirportHeliportExtension xmlns:old="http://www.aixm.aero/schema/5.1/event" gml:id="old"/></aixm:extension>`;

const featuresWith = (...slices: readonly SliceXml[]) =>
  airportsOf(messageOf(airportXml(UUID, ...slices)));
const at = (...slices: readonly SliceXml[]) => stateAt(featuresWith(...slices), JUNE);

const baseline = { sequence: 1, correction: 2, time: year, name: "base" };
const delta = { interpretation: "TEMPDELTA", sequence: 1, time: year };

describe("stateAt", () => {
  it("is the baseline as a snapshot when nothing is temporary", () => {
    const { state, changes, pendingChanges } = at(baseline);
    expect(state).toMatchObject({ interpretation: "SNAPSHOT", name: { value: "base" } });
    expect(state?.validTime.AbstractTimePrimitive).toMatchObject({
      kind: "TimeInstant",
      timePosition: { value: "2020-06-01T00:00:00.000Z" },
    });
    // A snapshot has neither, by rule TS_006.
    expect(state).not.toHaveProperty("sequenceNumber");
    expect(state).not.toHaveProperty("correctionNumber");
    expect(changes).toEqual([]);
    expect(pendingChanges).toEqual([]);
  });

  it("puts the values of a temporary delta in the place of those of the baseline", () => {
    const { state, changes } = at(
      { ...baseline, more: "<aixm:type>AD</aixm:type>" },
      { ...delta, name: "now" },
    );
    expect(state?.name?.value).toBe("now");
    expect(state?.type?.value).toBe("AD");
    expect(changes.map(({ property }) => property)).toEqual(["name"]);
    expect(changes[0]?.delta.interpretation).toBe("TEMPDELTA");
  });

  it("replaces a list as a whole, and does not merge it", () => {
    const { state } = at(
      { ...baseline, more: note("a") + note("b") },
      { ...delta, more: note("c") },
    );
    expect(state?.annotation?.map((property) => property?.Note?.id)).toEqual(["c"]);
  });

  it("has null for what a delta takes away", () => {
    const { state, changes } = at(
      { ...baseline, more: `<aixm:type>AD</aixm:type>${note("a")}` },
      { ...delta, more: `<aixm:type ${NIL}/><aixm:annotation ${NIL}/>` },
    );
    expect(state?.type).toBeNull();
    expect(state?.annotation).toEqual([null]);
    expect(changes.map(({ property }) => property)).toEqual(["type", "annotation"]);
  });

  it("replaces an extension of the same type, and keeps the others", () => {
    const { state, changes } = at(
      { ...baseline, more: eventExtension("first") + oldExtension },
      { ...delta, more: eventExtension("second") },
    );
    const ids = state?.extension?.map(
      ({ AbstractAirportHeliportExtension: held }) => `${held.kind} ${held.id}`,
    );
    expect(ids).toEqual([
      "event51:AirportHeliportExtension old",
      "AirportHeliportExtension esecond",
    ]);
    expect(changes.map(({ property }) => property)).toEqual(["extension"]);
  });

  it("takes the delta that began last when two change the same property, and lists both", () => {
    const late = period(from("2020-03-01"), to("2020-07-01"));
    const { state, changes } = at(
      { ...delta, sequence: 1, time: late, name: "late" },
      { ...delta, sequence: 2, name: "early" },
      baseline,
    );
    expect(state?.name?.value).toBe("late");
    expect(changes.map((change) => [change.property, change.delta.name?.value])).toEqual([
      ["name", "early"],
      ["name", "late"],
    ]);
  });

  it("does not take the numbers, the metadata or the lifetime of a delta", () => {
    const lifetime = `<aixm:featureLifetime><gml:TimePeriod gml:id="L">${from("2000-01-01")}${OPEN}</gml:TimePeriod></aixm:featureLifetime>`;
    const { state, changes } = at(baseline, { ...delta, lifetime });
    expect(state).not.toHaveProperty("featureLifetime");
    expect(changes).toEqual([]);
  });

  it("has no state without a baseline, and still tells the changes", () => {
    const { state, changes } = at({ ...delta, name: "now" });
    expect(state).toBeUndefined();
    expect(changes.map(({ property }) => property)).toEqual(["name"]);
  });

  it("tells the permanent deltas that are newer than the baseline, and does not apply them", () => {
    const permanent = { interpretation: "PERMDELTA" };
    const { state, pendingChanges } = at(
      { ...permanent, sequence: 1, time: instant("2020-01-01T00:00:00Z"), name: "in the baseline" },
      { ...permanent, sequence: 4, time: instant("2020-05-01T00:00:00Z"), name: "second" },
      { ...permanent, sequence: 2, time: instant("2020-04-01T00:00:00Z"), name: "first" },
      { ...permanent, sequence: 3, time: instant("2020-07-01T00:00:00Z"), name: "in the future" },
      { ...permanent, sequence: 5, time: instant("2020-05-02T00:00:00Z"), name: "wrong" },
      {
        ...permanent,
        sequence: 5,
        correction: 1,
        time: '<gml:validTime nilReason="inapplicable"/>',
        name: "cancelled",
      },
      baseline,
    );
    expect(state?.name?.value).toBe("base");
    expect(pendingChanges.map(({ name }) => name?.value)).toEqual(["first", "second"]);
  });

  it("tells all permanent deltas that have begun when there is no baseline", () => {
    const { pendingChanges } = at({
      interpretation: "PERMDELTA",
      time: instant("2010-01-01T00:00:00Z"),
      name: "only",
    });
    expect(pendingChanges.map(({ name }) => name?.value)).toEqual(["only"]);
  });

  it("merges features of several messages, and leaves them as they are", () => {
    const features = [...featuresWith(baseline), ...featuresWith({ ...delta, name: "now" })];
    const before = structuredClone(features);
    expect(stateAt(features, JUNE).state?.name?.value).toBe("now");
    expect(features).toEqual(before);
    expect(timeSlicesAt(features, JUNE).baseline?.name?.value).toBe("base");
  });

  it("gives a state that can be written", () => {
    const [airport] = featuresWith(
      { ...baseline, more: note("a") },
      { ...delta, more: `<aixm:type ${NIL}/>`, name: "now" },
    );
    const state = airport && stateAt(airport, JUNE).state;
    if (airport === undefined || state === undefined) {
      throw new Error("there is no state");
    }
    const message = {
      kind: "AIXMBasicMessage",
      id: "m",
      hasMember: [
        { AbstractAIXMFeature: { ...airport, timeSlice: [{ AirportHeliportTimeSlice: state }] } },
      ],
    } as const;
    const xml = buildAixm({ version: "5.1.1", message }, adapter);
    expect(parseAixm(xml, adapter).message.hasMember).toEqual(message.hasMember);
  });

  it("gives the type of the slices of the feature", () => {
    const [airport] = featuresWith(baseline);
    if (airport !== undefined) {
      const result = stateAt(airport, JUNE);
      expectTypeOf(result.state).toEqualTypeOf<AirportHeliportTimeSliceType | undefined>();
      expectTypeOf(result.pendingChanges).toEqualTypeOf<readonly AirportHeliportTimeSliceType[]>();
      expectTypeOf(result.changes[0]?.delta).toEqualTypeOf<
        AirportHeliportTimeSliceType | undefined
      >();
      expectTypeOf<"name">().toExtend<(typeof result.changes)[number]["property"]>();
      expectTypeOf<"sequenceNumber">().not.toExtend<(typeof result.changes)[number]["property"]>();
    }
    type Feature52 = NonNullable<AIXMBasicMessage52["hasMember"][number]["AbstractAIXMFeature"]>;
    expectTypeOf(stateAt<Feature52>).toBeCallableWith([], new Date());
  });

  it("throws on a date that is not valid", () => {
    expect(() => stateAt(featuresWith(baseline), new Date("nonsense"))).toThrow(RangeError);
  });
});
