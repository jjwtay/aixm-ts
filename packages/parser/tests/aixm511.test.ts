import type { AIXMBasicMessage } from "@aixm-ts/aixm511";
import type { XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { aixm51Namespaces, parseAIXMBasicMessage, parseMultiCurve } from "../src/aixm511.js";
import { readFixture } from "./fixtures.js";

function kindsOf(message: AIXMBasicMessage): (string | undefined)[] {
  return message.hasMember.map((member) => member.AbstractAIXMFeature?.kind);
}

const segment = (name: string, positions: string) =>
  `<gml:${name}><gml:posList>${positions}</gml:posList></gml:${name}>`;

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

  describe("with a message of AIXM 5.1", () => {
    const xml = readFixture("donlon-5.1/Donlon_excerpt.xml");

    it("rejects it by default", () => {
      expect(() => parseAIXMBasicMessage(xml, adapter)).toThrow(/expected root/);
    });

    it("reads it with aixm51Namespaces, Event included", () => {
      const message = parseAIXMBasicMessage(xml, adapter, { namespaceAliases: aixm51Namespaces });
      expect(kindsOf(message)).toEqual([
        "Glidepath",
        "VerticalStructure",
        "RunwayProtectArea",
        "StandardLevelTable",
        "StandardLevelColumn",
        "event51:Event",
        "Airspace",
      ]);
    });

    it("keeps a code that AIXM 5.1.1 spells in another way", () => {
      const message = parseAIXMBasicMessage(
        xml.replace(/(<aixm:StandardLevelTableTimeSlice[^]*?<aixm:name>)[^<]*/, "$1VFR_RVMS"),
        adapter,
        { namespaceAliases: aixm51Namespaces },
      );
      const [slice] = message.hasMember.flatMap(({ AbstractAIXMFeature: feature }) =>
        feature?.kind === "StandardLevelTable" ? feature.timeSlice : [],
      );
      expect(slice?.StandardLevelTableTimeSlice.name?.value).toBe("VFR_RVMS");
    });

    it("still reads AIXM 5.1.1 with them", () => {
      const other = readFixture("donlon-2025/Donlon_EADH_AirportHeliport.xml");
      expect(
        parseAIXMBasicMessage(other, adapter, { namespaceAliases: aixm51Namespaces }),
      ).toStrictEqual(parseAIXMBasicMessage(other, adapter));
    });
  });

  describe("with an extension that is not known", () => {
    const xml = readFixture("donlon-2018/DN_SAA.NEW_SAR.xml").replaceAll(
      "http://www.aixm.aero/schema/5.1/event",
      "urn:vendor",
    );

    it("rejects the message with unknownMembers: error", () => {
      expect(() => parseAIXMBasicMessage(xml, adapter, { unknownMembers: "error" })).toThrow(
        /extension\[0\]/,
      );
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
      // A valid extension is no error of the file, so nothing is `invalid`.
      expect(reports.filter(({ reason }) => reason === "invalid")).toEqual([]);
      expect(reports).toContainEqual(
        expect.objectContaining({
          reason: "unknownElement",
          path: expect.stringMatching(/AirspaceTimeSlice\/extension\[0\]\/\w+$/),
        }),
      );
    });
  });

  it("counts the segments of a curve by their name in the path of an error", () => {
    const xml = `<gml:MultiCurve xmlns:gml="http://www.opengis.net/gml/3.2" gml:id="m">
      <gml:curveMember><gml:Curve gml:id="c"><gml:segments>
        ${segment("GeodesicString", "52 -32 52 -31")}
        ${segment("LineStringSegment", "52 -31 53 -31")}
        ${segment("GeodesicString", "53 -31 north")}
      </gml:segments></gml:Curve></gml:curveMember></gml:MultiCurve>`;
    expect(() => parseMultiCurve(xml, adapter)).toThrow(
      /\/Curve\/segments\/GeodesicString\[1\]\/posList/,
    );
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
