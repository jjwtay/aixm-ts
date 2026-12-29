import type { AIXMBasicMessage } from "@aixm-ts/aixm511";
import type { AIXMBasicMessage as AIXMBasicMessage52 } from "@aixm-ts/aixm52";
import { type XmlAdapter, XmlDataError, XmlParseError, type XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { aixm51Namespaces, buildAIXMBasicMessage, parseAIXMBasicMessage } from "../src/aixm511.js";
import * as aixm52 from "../src/aixm52.js";
import {
  type AixmDocument,
  type AixmVersion,
  buildAixm,
  detectAixmVersion,
  parseAixm,
} from "../src/index.js";
import { readFixture } from "./fixtures.js";

const xml51 = readFixture("donlon-5.1/Donlon_excerpt.xml");
const xml511 = readFixture("donlon-2025/Donlon_EADH_AirportHeliport.xml");
const xml52 = readFixture("mapping-5.2/AIXM-586_SupportPCR_5.2_input.xml");
const xml53 = xml511.replaceAll("schema/5.1.1", "schema/5.3");
const MESSAGE_511 = "http://www.aixm.aero/schema/5.1.1/message";
const MESSAGE_51 = "http://www.aixm.aero/schema/5.1/message";

describe("detectAixmVersion", () => {
  it("tells the version by the namespace of the message", () => {
    expect(detectAixmVersion(xml51, adapter)).toBe("5.1");
    expect(detectAixmVersion(xml511, adapter)).toBe("5.1.1");
    expect(detectAixmVersion(xml52, adapter)).toBe("5.2");
    expectTypeOf(detectAixmVersion).returns.toEqualTypeOf<AixmVersion | undefined>();
  });

  it("does not need a prefix", () => {
    expect(detectAixmVersion(`<AIXMBasicMessage xmlns="${MESSAGE_51}"/>`, adapter)).toBe("5.1");
  });

  it.each([
    ["a version that is not supported", xml53],
    ["another root in the namespace", `<Other xmlns="${MESSAGE_511}"/>`],
    ["another document", "<kml/>"],
    ["a prefix without a declaration", "<message:AIXMBasicMessage/>"],
  ])("is undefined for %s", (_, xml) => {
    expect(detectAixmVersion(xml, adapter)).toBeUndefined();
  });

  it("throws the error of the adapter when it is not XML", () => {
    expect(() => detectAixmVersion("<a>", adapter)).toThrow(XmlParseError);
  });
});

describe("parseAixm", () => {
  it("reads AIXM 5.1.1 as parseAIXMBasicMessage does", () => {
    const document = parseAixm(xml511, adapter);
    expect(document).toStrictEqual({
      version: "5.1.1",
      message: parseAIXMBasicMessage(xml511, adapter),
    });
    expectTypeOf(document).toEqualTypeOf<AixmDocument>();
    if (document.version === "5.1.1") {
      expectTypeOf(document.message).toEqualTypeOf<AIXMBasicMessage>();
    }
  });

  it("reads AIXM 5.1 into the types of 5.1.1, without an option", () => {
    expect(parseAixm(xml51, adapter)).toStrictEqual({
      version: "5.1.1",
      message: parseAIXMBasicMessage(xml51, adapter, { namespaceAliases: aixm51Namespaces }),
    });
  });

  it("reads AIXM 5.2 into its own types", () => {
    const document = parseAixm(xml52, adapter);
    expect(document).toStrictEqual({
      version: "5.2",
      message: aixm52.parseAIXMBasicMessage(xml52, adapter),
    });
    if (document.version === "5.2") {
      expectTypeOf(document.message).toEqualTypeOf<AIXMBasicMessage52>();
    }
  });

  it("types what the versions have in common without a comparison of the version", () => {
    const designators = parseAixm(xml511, adapter).message.hasMember.flatMap(
      ({ AbstractAIXMFeature: feature }) => {
        if (feature?.kind !== "AirportHeliport") {
          return [];
        }
        const found: (string | undefined)[] = [];
        for (const { AirportHeliportTimeSlice: slice } of feature.timeSlice) {
          found.push(slice.designator?.value);
        }
        return found;
      },
    );
    expect(designators).toEqual(["EADH"]);
  });

  it("parses the XML once", () => {
    let count = 0;
    const counting: XmlAdapter = {
      parse: (xml) => {
        count += 1;
        return adapter.parse(xml);
      },
      serialize: (document) => adapter.serialize(document),
    };
    parseAixm(xml511, counting);
    expect(count).toBe(1);
  });

  it("passes the options on", () => {
    const xml = readFixture("donlon-2018/DN_SAA.NEW_SAR.xml").replaceAll(
      "http://www.aixm.aero/schema/5.1/event",
      "urn:vendor",
    );
    const reports: XmlReadReport[] = [];
    expect(() => parseAixm(xml, adapter, { unknownMembers: "error" })).toThrow(XmlDataError);
    parseAixm(xml, adapter, { errors: "report", onReport: (report) => reports.push(report) });
    expect(reports).not.toEqual([]);
  });

  it.each([
    ["5.1.1", MESSAGE_511],
    ["5.1", MESSAGE_51],
  ])("reads a namespace that an alias gives as that of %s", (_, target) => {
    const xml = xml51.replaceAll(MESSAGE_51, "urn:message");
    const namespaceAliases = { "urn:message": target };
    expect(parseAixm(xml, adapter, { namespaceAliases })).toStrictEqual(parseAixm(xml51, adapter));
  });

  it("rejects what it cannot read, with the name of the root", () => {
    expect(() => parseAixm(xml53, adapter)).toThrow(XmlDataError);
    expect(() => parseAixm(xml53, adapter)).toThrow(
      "/: expected an <AIXMBasicMessage> of AIXM 5.1, 5.1.1 or 5.2, " +
        "got <{http://www.aixm.aero/schema/5.3/message}AIXMBasicMessage>",
    );
    expect(() => parseAixm("<kml/>", adapter)).toThrow(/got <kml>/);
  });
});

describe("buildAixm", () => {
  it("writes the message as buildAIXMBasicMessage does", () => {
    const message = parseAIXMBasicMessage(xml511, adapter);
    expect(buildAixm({ version: "5.1.1", message }, adapter)).toBe(
      buildAIXMBasicMessage(message, adapter),
    );
  });

  it("writes AIXM 5.2", () => {
    const document = parseAixm(xml52, adapter);
    const xml = buildAixm(document, adapter);
    expect(detectAixmVersion(xml, adapter)).toBe("5.2");
    expect(parseAixm(xml, adapter)).toStrictEqual(document);
  });

  it("writes AIXM 5.1.1 also when AIXM 5.1 was read", () => {
    const document = parseAixm(xml51, adapter);
    const xml = buildAixm(document, adapter);
    expect(detectAixmVersion(xml, adapter)).toBe("5.1.1");
    expect(parseAixm(xml, adapter)).toStrictEqual(document);
  });

  it("passes the options on", () => {
    const message = parseAIXMBasicMessage(xml511, adapter);
    const options = { prefixes: { [MESSAGE_511]: "m" } };
    expect(buildAixm({ version: "5.1.1", message }, adapter, options)).toBe(
      buildAIXMBasicMessage(message, adapter, options),
    );
  });
});
