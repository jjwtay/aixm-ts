import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import { type AixmFeature, gmlIdOf, indexFeatures, parseAixm } from "../src/index.js";
import { readFixture } from "./fixtures.js";
import { airportsOf, airportXml, from, messageOf, OPEN, period } from "./messages.js";

const A = "9e51668f-bf8a-4f5b-ba6e-27087972b9b8";
const B = "4428d037-1cdf-433a-9bfa-d0857aaf448a";
const slice = { time: period(from("2020-01-01"), OPEN), name: "a" };
const message = messageOf(airportXml(A, slice), airportXml(B, slice));
const [a, b] = airportsOf(message);

describe("indexFeatures", () => {
  const index = indexFeatures(message);

  it.each([
    ["a UUID", A],
    ["a URN", `urn:uuid:${A}`],
    ["a URN in capitals", `URN:UUID:${A.toUpperCase()}`],
    ["the gml:id", `#uuid.${A}`],
    ["the gml:id without a #", `uuid.${A}`],
    ["a URN with a dot", `urn:uuid.${A}`],
    ["a URN of the gml:id", `urn:uuid:uuid.${A}`],
    ["a path to the gml:id", `#/m:AIXMBasicMessage/m:hasMember/aixm:X[@gml:id='uuid.${A}']`],
  ])("finds a feature by %s", (_, link) => {
    expect(index.find(link)).toEqual([a]);
  });

  it("finds a feature by the property that links to it", () => {
    expect(index.find({ href: `urn:uuid:${B}` })).toEqual([b]);
  });

  it.each([
    ["another feature", "urn:uuid:00000000-0000-0000-0000-000000000000"],
    ["another document", `http://example.com/features#uuid.${A}`],
    ["a property without a link", {}],
    ["a property that is null", null],
    ["no property", undefined],
    ["the name of a property of objects", "constructor"],
  ])("finds nothing by %s", (_, link) => {
    expect(index.find(link)).toEqual([]);
  });

  it("finds a feature whose identifier is not a valid UUID", () => {
    const other = messageOf(airportXml("EADD-1", slice));
    const [airport] = airportsOf(other);
    for (const link of ["urn:uuid:EADD-1", "uuid.EADD-1", "EADD-1"]) {
      expect(indexFeatures(other).find(link)).toEqual([airport]);
    }
  });

  it("finds every member that has the feature", () => {
    const twice = messageOf(airportXml(A, slice), airportXml(B, slice), airportXml(A, slice));
    expect(indexFeatures(twice).find(A)).toHaveLength(2);
  });

  it("follows the links of a message", () => {
    const { message: read } = parseAixm(
      readFixture("donlon-2025/DN_ATSA.ACT_1_sector_activation.xml"),
      fastXmlParserAdapter,
    );
    const found = indexFeatures(read).find("urn:uuid:127672b9-9521-4418-9fb4-81b623ac8c6f");
    expect(found.map(({ kind }) => kind)).toEqual(["Event"]);
    expectTypeOf(found).toEqualTypeOf<readonly AixmFeature[]>();
  });
});

describe("gmlIdOf", () => {
  const path = "#/faa:SubscriberFile/faa:Member/aixm:Runway";

  it.each([
    ["#", "#RWY_1", "RWY_1"],
    ["a path", `${path}[@gml:id='RWY_1']`, "RWY_1"],
    ["an encoded path", `${path}%5B@gml:id='RWY_1'%5D`, "RWY_1"],
    ["a path with spaces", `${path}%5B@gml:id ='RWY_1'%5D`, "RWY_1"],
    ["a path that is all encoded", `${path}%5b%40gml%3Aid%20%3D%20%22RWY_1%22%5d`, "RWY_1"],
    ["a path with one element", "#/aixm:Runway[@gml:id='RWY_1']", "RWY_1"],
  ])("finds it after %s", (_, link, id) => {
    expect(gmlIdOf(link)).toBe(id);
    expect(gmlIdOf({ href: link })).toBe(id);
  });

  it.each([
    ["a UUID", `urn:uuid:${A}`],
    ["another document", "http://example.com/features#RWY_1"],
    ["a path without an id", path],
    ["a path to something in a feature", `${path}[@gml:id='RWY_1']/aixm:timeSlice`],
    ["a path by another attribute", `${path}[@id='RWY_1']`],
    ["a path that is encoded wrongly", `${path}%5B@gml:id='100%'%5D`],
    ["a property without a link", {}],
    ["no property", undefined],
  ])("finds none in %s", (_, link) => {
    expect(gmlIdOf(link)).toBeUndefined();
    expectTypeOf(gmlIdOf).returns.toEqualTypeOf<string | undefined>();
  });
});
