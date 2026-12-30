/** Lines for the segments of routes that have none, as in the files of the FAA. */
import type { LineString } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  type AixmProperties,
  CoordinatesError,
  segmentLine,
  toGeoJson,
  type ToGeoJsonOptions,
  type ToGeoJsonReport,
} from "../src/index.js";
import { featureXml, messageOf, URN_4326 } from "./messages.js";

const pointXml = (id: string, position: string, kind = "ElevatedPoint") =>
  `<aixm:${kind} gml:id="${id}" srsName="${URN_4326}"><gml:pos>${position}</gml:pos></aixm:${kind}>`;
const fix = (id: string, position: string) =>
  featureXml(
    "DesignatedPoint",
    `<aixm:location>${pointXml(`${id}-p`, position, "Point")}</aixm:location>`,
    id,
  );
/** A feature with its position in the property `name`. */
const placed = (kind: string, name: string, id: string, position: string) =>
  featureXml(kind, `<aixm:${name}>${pointXml(`${id}-p`, position)}</aixm:${name}>`, id);

const endXml = (end: "start" | "end", content: string) =>
  `<aixm:${end}><aixm:EnRouteSegmentPoint gml:id="${end}-1">${content}</aixm:EnRouteSegmentPoint></aixm:${end}>`;
const linkXml = (choice: string, href: string) =>
  `<aixm:pointChoice_${choice} xlink:href="${href}"/>`;
const between = (start: string, end: string) =>
  endXml("start", linkXml("fixDesignatedPoint", start)) +
  endXml("end", linkXml("fixDesignatedPoint", end));
const segment = (content: string) => featureXml("RouteSegment", content, "s");

const A = fix("a", "50 10");
const B = fix("b", "51 12");

function convert(members: readonly string[], options: ToGeoJsonOptions = {}) {
  const reports: ToGeoJsonReport[] = [];
  const onReport = (report: ToGeoJsonReport) => reports.push(report);
  const { features } = toGeoJson(messageOf(...members), {
    segmentLines: true,
    onReport,
    ...options,
  });
  return {
    segments: features.filter(({ properties }) => properties["@type"] === "RouteSegment"),
    reports: reports.map(({ path, message }) => `${path}: ${message}`),
  };
}

const lineOf = (...members: readonly string[]) => convert(members).segments[0]?.geometry;
const line = (...coordinates: number[][]): LineString => ({ type: "LineString", coordinates });

/** A time slice of a point, and when it is valid. */
const slice = (id: string, interpretation: string, time: string, position: string) =>
  `<aixm:timeSlice><aixm:DesignatedPointTimeSlice gml:id="${id}"><gml:validTime>
    <gml:TimePeriod gml:id="${id}-t">${time}</gml:TimePeriod></gml:validTime>
    <aixm:interpretation>${interpretation}</aixm:interpretation><aixm:location>
    ${pointXml(`${id}-p`, position, "Point")}</aixm:location></aixm:DesignatedPointTimeSlice></aixm:timeSlice>`;
const time = (begin: string, end = "") =>
  `<gml:beginPosition>${begin}</gml:beginPosition>` +
  (end === ""
    ? '<gml:endPosition indeterminatePosition="unknown"/>'
    : `<gml:endPosition>${end}</gml:endPosition>`);
const point = (id: string, ...slices: readonly string[]) =>
  `<aixm:DesignatedPoint gml:id="${id}"><gml:identifier codeSpace="urn:uuid:">uuid-a</gml:identifier>
    ${slices.join("")}</aixm:DesignatedPoint>`;

describe("toGeoJson with segmentLines", () => {
  it("makes a line between the ends, and says that it did", () => {
    const { segments, reports } = convert([segment(between("#a", "#b")), A, B]);
    expect(segments).toHaveLength(1);
    expect(segments[0]?.geometry).toEqual(line([10, 50], [12, 51]));
    expect(segments[0]?.properties["@madeFrom"]).toEqual(["start", "end"]);
    expect(segments[0]?.properties).not.toHaveProperty("@geometry");
    expect(reports).toEqual([]);
    expectTypeOf<AixmProperties["@madeFrom"]>().toEqualTypeOf<readonly string[] | undefined>();
  });

  it("makes none without the option", () => {
    for (const options of [{}, { segmentLines: false }]) {
      const { features } = toGeoJson(messageOf(segment(between("#a", "#b")), A, B), options);
      expect(features[0]?.geometry).toBeNull();
      expect(features[0]?.properties).not.toHaveProperty("@madeFrom");
    }
  });

  it.each([
    ["a UUID", "urn:uuid:uuid-a", "urn:uuid:uuid-b"],
    ["a path", "#/m:X/m:hasMember/aixm:Y%5B@gml:id ='a'%5D", "#/aixm:Y[@gml:id='b']"],
  ])("follows links with %s", (_, start, end) => {
    expect(lineOf(segment(between(start, end)), A, B)).toEqual(line([10, 50], [12, 51]));
  });

  it.each([
    ["navaidSystem", "Navaid", "location"],
    ["runwayPoint", "RunwayCentrelinePoint", "location"],
    ["aimingPoint", "TouchDownLiftOff", "aimingPoint"],
    ["airportReferencePoint", "AirportHeliport", "ARP"],
  ])("takes an end that is a %s", (choice, kind, name) => {
    const xml = segment(
      endXml("start", linkXml(choice, "#c")) + endXml("end", linkXml("fixDesignatedPoint", "#b")),
    );
    expect(lineOf(xml, placed(kind, name, "c", "49 9"), B)).toEqual(line([9, 49], [12, 51]));
  });

  it("takes an end with a position of its own, which is a feature as before", () => {
    const own = `<aixm:pointChoice_position>${pointXml("own", "49 9", "Point")}</aixm:pointChoice_position>`;
    const xml = segment(endXml("start", own) + endXml("end", linkXml("fixDesignatedPoint", "#b")));
    const { segments } = convert([xml, B]);
    expect(segments.map(({ geometry }) => geometry)).toEqual([
      { type: "Point", coordinates: [9, 49] },
      line([9, 49], [12, 51]),
    ]);
    const without = convert([xml, B], { segmentLines: false }).segments;
    expect(without).toEqual(segments.slice(0, 1));
  });

  it("keeps the line that a segment has", () => {
    const curve = `<aixm:curveExtent><aixm:Curve gml:id="k" srsName="${URN_4326}"><gml:segments>
      <gml:GeodesicString><gml:posList>50 10 55 11 51 12</gml:posList></gml:GeodesicString>
      </gml:segments></aixm:Curve></aixm:curveExtent>`;
    const [start = "", end = ""] = between("#a", "#b").split(/(?=<aixm:end>)/);
    const { segments } = convert([segment(start + curve + end), A, B]);
    expect(segments.map(({ geometry }) => geometry)).toEqual([line([10, 50], [11, 55], [12, 51])]);
    expect(segments[0]?.properties).not.toHaveProperty("@madeFrom");
  });

  it.each([
    ["east", "52 174", "51 -177", line([174, 52], [183, 51])],
    ["west", "51 -177", "52 174", line([-177, 51], [-186, 52])],
  ])("goes the short way over 180 degrees to the %s", (_, a, b, expected) => {
    expect(lineOf(segment(between("#a", "#b")), fix("a", a), fix("b", b))).toEqual(expected);
  });

  it("leaves out heights", () => {
    const high = fix("a", "50 10 300").replace("<gml:pos>", '<gml:pos srsDimension="3">');
    expect(lineOf(segment(between("#a", "#b")), high, B)).toEqual(line([10, 50], [12, 51]));
  });

  it("reports the ends without a position, and gives no line", () => {
    const { segments, reports } = convert([
      segment(between("#a", "#nowhere")),
      A,
      segment(endXml("start", linkXml("fixDesignatedPoint", "#empty"))),
      featureXml("DesignatedPoint", "", "empty"),
    ]);
    expect(segments.map(({ geometry }) => geometry)).toEqual([null, null]);
    expect(segments[0]?.properties).not.toHaveProperty("@madeFrom");
    expect(reports).toEqual([
      'hasMember[0].timeSlice[0].end: there is no line, since "#nowhere" has no position in the message',
      'hasMember[2].timeSlice[0].start: there is no line, since "#empty" has no position in the message',
      "hasMember[2].timeSlice[0].end: there is no line, since the end is not known",
    ]);
  });

  it("does not report a segment without ends, such as a change of something else", () => {
    expect(convert([segment("")])).toMatchObject({ segments: [{ geometry: null }], reports: [] });
  });

  it("treats a position that cannot be converted as the point itself", () => {
    const wrong = fix("a", "50 10").replace(URN_4326, "urn:ogc:def:crs:EPSG::32610");
    const members = [segment(between("#a", "#b")), wrong, B];
    expect(() => convert(members)).toThrow(CoordinatesError);
    const { segments, reports } = convert(members, { errors: "report" });
    expect(segments[0]?.geometry).toBeNull();
    expect(reports).toEqual([
      expect.stringMatching(/^hasMember\[0\]\.timeSlice\[0\]\.start: there is no line/),
      expect.stringMatching(/^hasMember\[1\]\.timeSlice\[0\]\.location: /),
    ]);
  });

  describe("of a point with several time slices", () => {
    const always = `<gml:validTime><gml:TimePeriod gml:id="t">${time("2020-01-01T00:00:00Z")}</gml:TimePeriod></gml:validTime>`;
    const lasting = (xml: string) => xml.replaceAll("<gml:validTime/>", always);
    const members = [
      lasting(segment(between("#a", "#b"))),
      lasting(B),
      point("a", slice("a1", "BASELINE", time("2020-01-01T00:00:00Z"), "40 1")),
      // The same point in another message, where it has another gml:id.
      point(
        "other",
        slice("a2", "BASELINE", time("2024-01-01T00:00:00Z"), "42 2"),
        slice("a3", "TEMPDELTA", time("2025-01-01T00:00:00Z", "2025-02-01T00:00:00Z"), "43 3"),
      ),
    ];

    it.each([
      ["2021-01-01T00:00:00Z", [1, 40]],
      ["2024-06-01T00:00:00Z", [2, 42]],
      ["2025-01-15T00:00:00Z", [3, 43]],
    ])("goes to where it is at the date %s", (date, position) => {
      const { segments, reports } = convert(members, { date: new Date(date) });
      expect(segments.map(({ geometry }) => geometry)).toEqual([line(position, [12, 51])]);
      expect(reports).toEqual([]);
    });

    it("goes to the last position that is not temporary without a date", () => {
      expect(convert(members).segments[0]?.geometry).toEqual(line([2, 42], [12, 51]));
    });

    it("has no line before the point is there", () => {
      const late = members.with(2, "").filter((xml) => xml !== "");
      const { segments, reports } = convert(late, { date: new Date("2021-01-01T00:00:00Z") });
      expect(segments[0]?.geometry).toBeNull();
      expect(reports[0]).toMatch(/start: there is no line/);
    });
  });
});

describe("segmentLine", () => {
  const { features } = toGeoJson(
    messageOf(segment(between("#/aixm:DesignatedPoint%5B@gml:id='a'%5D", "urn:uuid:uuid-b"))),
  );
  const properties = features[0]?.properties ?? { "@type": "" };

  it("makes the line from the positions that it asks for", () => {
    const positions = new Map([
      ["#/aixm:DesignatedPoint%5B@gml:id='a'%5D", [174, 52, 100]],
      ["urn:uuid:uuid-b", [-177, 51]],
    ]);
    const result = segmentLine(properties, (link) => positions.get(link));
    expect(result).toEqual(line([174, 52], [183, 51]));
    expectTypeOf(result).toEqualTypeOf<LineString | undefined>();
  });

  it("takes the start and the end alone", () => {
    const { start, end } = properties;
    expect(segmentLine({ start, end }, () => [1, 2])).toEqual(line([1, 2], [1, 2]));
  });

  it.each([
    [
      "one end has no position",
      properties,
      (link: string) => (link.startsWith("#") ? [1, 2] : undefined),
    ],
    ["one end is missing", { start: properties.start }, () => [1, 2]],
    ["one end is null", { ...properties, end: null }, () => [1, 2]],
    ["there are no ends", {}, () => [1, 2]],
  ])("gives none when %s", (_, held, positionOf) => {
    expect(segmentLine(held, positionOf)).toBeUndefined();
  });
});
