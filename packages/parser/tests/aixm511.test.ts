import type { AIXMBasicMessage } from "@aixm-ts/aixm511";
import type { XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { buildAIXMBasicMessage, parseAIXMBasicMessage } from "../src/aixm511.js";
import { contentOf } from "./content.js";
import { fixtures, readFixture } from "./fixtures.js";

/** Where a program finds the schemas: no part of the data, and not kept. */
const isSchemaLocation = (part: string) => part.includes("}schemaLocation=");
/** The reason why an element has no value. See the README: it is reported, and lost. */
const isNilReason = (part: string) => part.includes(" nilReason=");
const nilReasons = (parts: readonly string[]) => parts.filter(isNilReason).length;

function kindsOf(message: AIXMBasicMessage): (string | undefined)[] {
  return message.hasMember.map((member) => member.AbstractAIXMFeature?.kind);
}

describe.each(fixtures)("%s", (file) => {
  const xml = readFixture(file);
  const reports: XmlReadReport[] = [];
  const message = parseAIXMBasicMessage(xml, adapter, {
    onReport: (report) => reports.push(report),
  });
  const built = buildAIXMBasicMessage(message, adapter);
  const written = contentOf(xml);

  it("has a feature in every member", () => {
    expect(message.hasMember.length).toBeGreaterThan(0);
    expect(kindsOf(message)).not.toContain(undefined);
  });

  it("is written again with all that it had", () => {
    const expected = written.filter((part) => !isSchemaLocation(part) && !isNilReason(part));
    expect(contentOf(built).filter((part) => !isNilReason(part))).toEqual(expected);
    expect(parseAIXMBasicMessage(built, adapter)).toStrictEqual(message);
  });

  it("reports every nilReason that is lost, and nothing else", () => {
    expect(reports.filter(({ name }) => name !== "nilReason")).toEqual([]);
    expect(reports).toHaveLength(nilReasons(written) - nilReasons(contentOf(built)));
  });
});

describe("parseAIXMBasicMessage", () => {
  it("reads the events of a digital NOTAM", () => {
    const message = parseAIXMBasicMessage(
      readFixture("donlon-2022/DN_NAV.UNS_2_VOR_part_unserviceable.xml"),
      adapter,
    );
    expectTypeOf(message).toEqualTypeOf<AIXMBasicMessage>();
    const feature = message.hasMember[0]?.AbstractAIXMFeature;
    expect(feature?.kind).toBe("Event");
    if (feature?.kind === "Event") {
      expect(feature.timeSlice[0]?.EventTimeSlice.scenario).toMatchObject({ value: "NAV.UNS" });
    }
  });

  it("types the properties of a feature by its kind", () => {
    const message = parseAIXMBasicMessage(
      readFixture("donlon-2025/Donlon_EADH_AirportHeliport.xml"),
      adapter,
    );
    const designators = message.hasMember.flatMap(({ AbstractAIXMFeature: feature }) =>
      feature?.kind === "AirportHeliport"
        ? feature.timeSlice.map((slice) => slice.AirportHeliportTimeSlice.designator?.value)
        : [],
    );
    expect(designators).toEqual(["EADH"]);
  });
});
