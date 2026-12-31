/** What the functions that read a message leave out by default, where the schema has an error. */
import type { XmlAdapter, XmlReadOptions, XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import * as aixm511 from "../src/aixm511.js";
import * as aixm52 from "../src/aixm52.js";
import { type AixmMessage, parseAixm } from "../src/index.js";
import { airportXml, from, messageXml, OPEN, period } from "./messages.js";

type Read = (xml: string, adapter: XmlAdapter, options?: XmlReadOptions) => AixmMessage;

const read: Read = (xml, ...rest) => parseAixm(xml, ...rest).message;
const as51 = (xml: string) => xml.replaceAll("schema/5.1.1", "schema/5.1");
const as52 = (xml: string) => xml.replaceAll("schema/5.1.1", "schema/5.2");
const same = (xml: string) => xml;

const VENDOR = '<v:Extra xmlns:v="urn:vendor"><v:colour>red</v:colour></v:Extra>';
const EVENT =
  '<event:AirportHeliportExtension xmlns:event="http://www.aixm.aero/schema/5.1.1/event" gml:id="e"/>';
const STRICT: XmlReadOptions = { unknownMembers: "error", emptyScalars: "error" };

const extension = (content: string) => `<aixm:extension>${content}</aixm:extension>`;
const arp = (accuracy: string) =>
  `<aixm:ARP><aixm:ElevatedPoint gml:id="p" srsName="urn:ogc:def:crs:EPSG::4326">
    <gml:pos>52 -32</gml:pos>${accuracy}</aixm:ElevatedPoint></aixm:ARP>`;
const EMPTY_NUMBER = arp("<aixm:horizontalAccuracy/>");

/** A message with an airport that has `more` in its time slice. */
const airportWith = (more: string) =>
  messageXml(
    airportXml("dd062d88-3e64-4a5d-bebd-89476db9ebea", {
      time: period(from("2020-01-01T00:00:00Z"), OPEN),
      name: "DONLON",
      more,
    }),
  );

function sliceOf(message: AixmMessage) {
  const feature = message.hasMember[0]?.AbstractAIXMFeature;
  return feature?.kind === "AirportHeliport"
    ? feature.timeSlice[0]?.AirportHeliportTimeSlice
    : undefined;
}

function readWith(parse: Read, xml: string, options: XmlReadOptions = {}) {
  const reports: XmlReadReport[] = [];
  const message = parse(xml, adapter, { ...options, onReport: (report) => reports.push(report) });
  return { slice: sliceOf(message), paths: reports.map(({ path }) => path) };
}

describe.each<[string, Read, (xml: string) => string]>([
  ["parseAixm with AIXM 5.1.1", read, same],
  ["parseAixm with AIXM 5.1", read, as51],
  ["parseAIXMBasicMessage of 5.1.1", aixm511.parseAIXMBasicMessage, same],
])("%s", (_, parse, version) => {
  it("leaves out an extension that is not known, and tells it", () => {
    const { slice, paths } = readWith(parse, version(airportWith(extension(VENDOR))));
    expect(slice?.name?.value).toBe("DONLON");
    expect(slice?.extension).toBeUndefined();
    expect(paths).toEqual([expect.stringMatching(/\/extension\[0\]\/Extra$/)]);
  });

  it("tells it in the same way with errors: report", () => {
    const xml = version(airportWith(extension(VENDOR)));
    const reportsWith = (options: XmlReadOptions) => {
      const reports: XmlReadReport[] = [];
      parse(xml, adapter, { ...options, onReport: (report) => reports.push(report) });
      return reports;
    };
    expect(reportsWith({ errors: "report" })).toEqual(reportsWith({}));
    expect(reportsWith({ errors: "report" }).map(({ reason }) => reason)).toEqual([
      "unknownElement",
    ]);
  });

  it("reads it without onReport too", () => {
    expect(sliceOf(parse(version(airportWith(extension(VENDOR))), adapter))?.name?.value).toBe(
      "DONLON",
    );
  });

  it("keeps an Event extension beside it", () => {
    const xml = version(airportWith(extension(VENDOR) + extension(EVENT)));
    const { slice, paths } = readWith(parse, xml);
    expect(slice?.extension).toHaveLength(1);
    expect(slice?.extension?.[0]).toMatchObject({
      AbstractAirportHeliportExtension: { id: "e" },
    });
    expect(paths).toHaveLength(1);
  });

  it.each([
    ["a misspelled element", "<aixm:AirportHeliportExtenson/>"],
    ["nothing", ""],
  ])("rejects an extension with %s", (_name, content) => {
    expect(() => parse(version(airportWith(extension(content))), adapter)).toThrow(/extension/);
  });

  it.each<[string, XmlReadOptions]>([
    ["both options", STRICT],
    ["unknownMembers", { unknownMembers: "error" }],
  ])("rejects an unknown extension when the caller is strict with %s", (_name, options) => {
    const xml = version(airportWith(extension(VENDOR)));
    expect(() => parse(xml, adapter, options)).toThrow(/extension/);
  });
});

describe.each<[string, Read, (xml: string) => string]>([
  ["parseAixm with AIXM 5.1.1", read, same],
  ["parseAixm with AIXM 5.1", read, as51],
  ["parseAixm with AIXM 5.2", read, as52],
  ["parseAIXMBasicMessage of 5.1.1", aixm511.parseAIXMBasicMessage, same],
  ["parseAIXMBasicMessage of 5.2", aixm52.parseAIXMBasicMessage, as52],
])("%s", (_, parse, version) => {
  const xml = version(airportWith(EMPTY_NUMBER));

  it("reads an empty number as missing, and tells it", () => {
    const { slice, paths } = readWith(parse, xml);
    expect(slice?.ARP).toMatchObject({ ElevatedPoint: { pos: { value: [52, -32] } } });
    expect(slice?.ARP?.ElevatedPoint).not.toHaveProperty("horizontalAccuracy");
    expect(paths).toEqual([expect.stringMatching(/horizontalAccuracy$/)]);
  });

  it("still rejects a number that is none", () => {
    const wrong = version(
      airportWith(arp('<aixm:horizontalAccuracy uom="M">x</aixm:horizontalAccuracy>')),
    );
    expect(() => parse(wrong, adapter)).toThrow(/horizontalAccuracy/);
  });

  it("rejects an empty number when the caller is strict", () => {
    expect(() => parse(xml, adapter, STRICT)).toThrow(/horizontalAccuracy/);
    expect(() => parse(xml, adapter, { emptyScalars: "error" })).toThrow(/horizontalAccuracy/);
  });

  it("takes an option that is undefined as one that is not given", () => {
    // Callers without exactOptionalPropertyTypes can pass it.
    const options = { emptyScalars: undefined, unknownMembers: undefined } as unknown;
    expect(sliceOf(parse(xml, adapter, options as XmlReadOptions))?.name?.value).toBe("DONLON");
  });
});

describe("parseAixm with an extension in AIXM 5.2", () => {
  it("leaves an empty object in its place, and tells it", () => {
    const { slice, paths } = readWith(read, as52(airportWith(extension(VENDOR))));
    expect(slice?.extension).toEqual([{}]);
    expect(paths).toEqual([expect.stringMatching(/\/extension\[0\]\/Extra$/)]);
  });
});

describe("the parse functions of single elements", () => {
  it("stay strict", () => {
    const point = `<aixm:ElevatedPoint gml:id="p" xmlns:gml="http://www.opengis.net/gml/3.2"
      xmlns:aixm="http://www.aixm.aero/schema/5.1.1"><gml:pos>52 -32</gml:pos>
      <aixm:horizontalAccuracy/></aixm:ElevatedPoint>`;
    expect(() => aixm511.parseElevatedPoint(point, adapter)).toThrow(/horizontalAccuracy/);
    expect(() => aixm52.parseElevatedPoint(as52(point), adapter)).toThrow(/horizontalAccuracy/);
  });
});
