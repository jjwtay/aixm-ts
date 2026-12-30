/** Arcs given by their centre, and links between geometries: common in airspaces. */
import type { Position } from "geojson";
import { describe, expect, it } from "vitest";

import { toGeoJson, type ToGeoJsonOptions } from "../src/index.js";
import {
  airspaceXml,
  curveXml,
  featureXml,
  messageOf,
  readMessage,
  surfaceXml,
  URN_4326,
} from "./messages.js";

const circle = (center: string, radius = '<gml:radius uom="NM">4</gml:radius>') =>
  curveXml(`<gml:CircleByCenterPoint numArc="1">${center}${radius}</gml:CircleByCenterPoint>`);

const arc = (center: string, start: number, end: number) =>
  `<gml:ArcByCenterPoint numArc="1"><gml:pos>${center}</gml:pos><gml:radius uom="KM">100</gml:radius>
   <gml:startAngle uom="deg">${start}</gml:startAngle><gml:endAngle uom="deg">${end}</gml:endAngle></gml:ArcByCenterPoint>`;

function ringOf(message: Parameters<typeof toGeoJson>[0], options?: ToGeoJsonOptions): Position[] {
  const found = toGeoJson(message, options).features.find(
    ({ geometry }) => geometry?.type === "Polygon",
  );
  return found?.geometry?.type === "Polygon" ? (found.geometry.coordinates[0] ?? []) : [];
}

const ringOfCurve = (curve: string, srsName = URN_4326, options?: ToGeoJsonOptions) =>
  ringOf(messageOf(airspaceXml(surfaceXml(curve, srsName))), options);

const extent = (ring: readonly Position[], axis: 0 | 1) => {
  const values = ring.map((position) => position[axis] ?? Number.NaN);
  return [Math.min(...values), Math.max(...values)] as const;
};

describe("a circle by its centre", () => {
  it("has its radius on the ellipsoid", () => {
    const ring = ringOf(readMessage("donlon-2025/DN_SAA.NEW_1_R_SAR_circle_0_airports_1_FIR.xml"));
    expect(ring).toHaveLength(65);
    expect(ring[0]).toEqual(ring.at(-1));
    // 7408 m along the meridian, whose radius of curvature is 6 376 344 m here.
    expect(extent(ring, 1)[1]).toBeCloseTo(53.103333 + 0.066566, 5);
    expect(extent(ring, 1)[0]).toBeCloseTo(53.103333 - 0.066566, 4);
    const [west, east] = extent(ring, 0);
    expect((west + east) / 2).toBeCloseTo(-40.033056, 6);
    // 7408 m along the parallel, whose radius is 3 842 006 m here.
    expect(east - west).toBeCloseTo(2 * 0.110476, 3);
  });

  it("has as many lines as arcSegments says", () => {
    expect(
      ringOfCurve(circle("<gml:pos>50 10</gml:pos>"), URN_4326, { arcSegments: 8 }),
    ).toHaveLength(9);
  });

  it.each([
    ["[nmi_i]", 1],
    ["NM", 1],
    ["km", 1.852],
    ["M", 1852],
    ["ft", 1852 / 0.3048],
  ])("takes a radius in %s", (uom, value) => {
    const ring = ringOfCurve(
      circle("<gml:pos>0 10</gml:pos>", `<gml:radius uom="${uom}">${value}</gml:radius>`),
    );
    expect(extent(ring, 1)[1]).toBeCloseTo(1852 / 6335439 / (Math.PI / 180), 6);
  });

  it("does not guess an unknown unit", () => {
    expect(() =>
      ringOfCurve(circle("<gml:pos>0 10</gml:pos>", '<gml:radius uom="parsec">1</gml:radius>')),
    ).toThrow(/parsec/);
  });

  it("follows a link to the point of another feature", () => {
    const point = featureXml(
      "DesignatedPoint",
      `<aixm:location><aixm:Point gml:id="p" srsName="${URN_4326}"><gml:pos>50 10</gml:pos></aixm:Point></aixm:location>`,
      "d",
    );
    const airspace = airspaceXml(surfaceXml(circle('<gml:pointProperty xlink:href="#p"/>')));
    const expected = ringOfCurve(circle("<gml:pos>50 10</gml:pos>"));
    expect(expected).toHaveLength(65);
    expect(ringOf(messageOf(airspace, point))).toEqual(expected);
  });

  it("is an error in a projected reference system", () => {
    expect(() =>
      ringOfCurve(circle("<gml:pos>500000 5500000</gml:pos>"), "urn:ogc:def:crs:EPSG::32610", {
        reproject: () => [0, 0],
      }),
    ).toThrow(/32610/);
  });
});

/** The part of a circle between two angles, as a ring over its centre. */
const sector = (start: number, end: number, srsName = URN_4326) => {
  const center = srsName === URN_4326 ? "50 10" : "10 50";
  const line = `<gml:LineStringSegment><gml:posList>${center} ${center}</gml:posList></gml:LineStringSegment>`;
  return ringOfCurve(curveXml(arc(center, start, end) + line), srsName);
};

describe("an arc by its centre", () => {
  it("has bearings from the north, clockwise, where the latitude is first", () => {
    const ring = sector(0, 90);
    expect(extent(ring, 0)[0]).toBeCloseTo(10, 6);
    expect(extent(ring, 1)[1]).toBeCloseTo(50.8989, 3);
    expect(extent(ring, 0)[1]).toBeGreaterThan(11.3);
    expect(extent(ring, 1)[0]).toBeGreaterThan(49.98);
  });

  it("goes counterclockwise to a smaller angle", () => {
    const short = sector(90, 0);
    expect(extent(short, 0)[0]).toBeCloseTo(10, 6);
    const long = sector(90, 360);
    expect(extent(long, 0)[0]).toBeLessThan(8.7);
  });

  it("goes past the north with an angle of more than 360", () => {
    const ring = sector(270, 450);
    expect(extent(ring, 0)[0]).toBeLessThan(8.7);
    expect(extent(ring, 0)[1]).toBeGreaterThan(11.3);
    expect(extent(ring, 1)[0]).toBeGreaterThan(49.98);
  });

  it("has angles from the east, counterclockwise, where the longitude is first", () => {
    const ring = sector(0, 90, "EPSG:4326");
    expect(extent(ring, 0)[1]).toBeGreaterThan(11.3);
    expect(extent(ring, 0)[0]).toBeCloseTo(10, 6);
    expect(extent(ring, 1)[1]).toBeCloseTo(50.8989, 3);
  });
});

describe("links between geometries", () => {
  it.each([
    ["its id", "#b"],
    ["a path", "#/m:AIXMBasicMessage/m:hasMember/aixm:GeoBorder//aixm:Curve%5B@gml:id ='b'%5D"],
  ])("finds a curve of the message by %s", (_, href) => {
    const border = featureXml(
      "GeoBorder",
      `<aixm:border><aixm:Curve gml:id="b" srsName="${URN_4326}"><gml:segments><gml:GeodesicString>
       <gml:posList>50 10 50 11 51 11 50 10</gml:posList></gml:GeodesicString></gml:segments></aixm:Curve></aixm:border>`,
      "g",
    );
    const airspace = airspaceXml(surfaceXml(`<gml:curveMember xlink:href="${href}"/>`));
    expect(ringOf(messageOf(airspace, border))).toEqual([
      [10, 50],
      [11, 50],
      [11, 51],
      [10, 50],
    ]);
  });
});

/** An airspace whose first volume has the curve "k", and whose second has a link to it. */
const airspace = (id: string, longitude: number) => {
  const east = longitude + 1;
  const square = `<gml:GeodesicString><gml:posList>50 ${longitude} 50 ${east} 51 ${east} 50 ${longitude}</gml:posList></gml:GeodesicString>`;
  return airspaceXml(surfaceXml(curveXml(square)), surfaceXml('<gml:curveMember xlink:href="#k"/>'))
    .replace('gml:id="f"', `gml:id="${id}"`)
    .replace("uuid-f", id);
};

describe("a link to an id that two features have", () => {
  it("is to the geometry in its own feature", () => {
    const { features } = toGeoJson(messageOf(airspace("a", 10), airspace("b", 20)));
    const begins = features.map(({ geometry }) =>
      geometry?.type === "Polygon" ? geometry.coordinates[0]?.[0]?.[0] : undefined,
    );
    expect(begins).toEqual([10, 10, 20, 20]);
  });
});
