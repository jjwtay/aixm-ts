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

  it("reads the events of version 1 of Event, with what version 2 does not have", () => {
    const message = parseAIXMBasicMessage(readFixture("donlon-2018/DN_SAA.NEW_SAR.xml"), adapter);
    const features = message.hasMember.map((member) => member.AbstractAIXMFeature);
    const event = features.find((feature) => feature?.kind === "event51:Event");
    const airspace = features.find((feature) => feature?.kind === "Airspace");
    const slice = event?.timeSlice[0]?.EventTimeSlice;
    expect(slice?.encoding?.value).toBe("DIGITAL");
    expect(slice?.textNOTAM?.[0]?.NOTAM.affectedFIR?.value).toBe("EAAD");
    const [extension] = airspace?.timeSlice[0]?.AirspaceTimeSlice.extension ?? [];
    expect(extension?.AbstractAirspaceExtension.kind).toBe("event51:AirspaceExtension");
  });

  describe("with an extension that is not known", () => {
    const xml = readFixture("donlon-2018/DN_SAA.NEW_SAR.xml").replaceAll(
      "http://www.aixm.aero/schema/5.1/event",
      "urn:vendor",
    );

    it("rejects the message by default", () => {
      expect(() => parseAIXMBasicMessage(xml, adapter)).toThrow(/extension\[0\]/);
    });

    it("leaves out the extension only, and tells it, with errors: report", () => {
      const reports: XmlReadReport[] = [];
      const message = parseAIXMBasicMessage(xml, adapter, {
        errors: "report",
        onReport: (report) => reports.push(report),
      });
      const [slice] = message.hasMember.flatMap(({ AbstractAIXMFeature: feature }) =>
        feature?.kind === "Airspace" ? feature.timeSlice : [],
      );
      expect(slice?.AirspaceTimeSlice.type?.value).toBe("R");
      expect(slice?.AirspaceTimeSlice.extension).toBeUndefined();
      expect(reports.map(({ path }) => path)).toContainEqual(
        expect.stringMatching(/AirspaceTimeSlice\/extension\[0\]$/),
      );
    });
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
