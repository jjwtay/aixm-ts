import type { parseAixm } from "@aixm-ts/parser";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  type AixmProperties,
  CoordinatesError,
  toGeoJson,
  type ToGeoJsonOptions,
  type ToGeoJsonReport,
} from "../src/index.js";
import { airspaceXml, featureXml, messageOf, readMessage, SQUARE, surfaceXml } from "./messages.js";

const ring = (feature: Feature<Geometry | null> | undefined): Position[] =>
  feature?.geometry?.type === "Polygon" ? (feature.geometry.coordinates[0] ?? []) : [];

const limit = (feet: number) => `<aixm:upperLimit uom="FT">${feet}</aixm:upperLimit>`;

describe("toGeoJson", () => {
  it("gives the point of an airport, with the longitude first", () => {
    const result = toGeoJson(readMessage("donlon-2025/Donlon_EADH_AirportHeliport.xml"));
    expectTypeOf(result).toEqualTypeOf<FeatureCollection<Geometry | null, AixmProperties>>();
    const [airport] = result.features.filter(({ properties }) => properties["@geometry"] === "ARP");
    expect(airport?.geometry).toEqual({ type: "Point", coordinates: [-32.035, 52.28888889] });
    expect(airport?.properties).toMatchObject({
      "@type": "AirportHeliport",
      "@identifier": expect.stringMatching(/^[\da-f-]{36}$/),
      interpretation: "BASELINE",
      designator: "EADH",
      // What the point has beside its position is where the point was.
      ARP: { elevation: { uom: "M", value: "18" }, verticalDatum: "EGM_96" },
    });
    expect(airport?.properties).not.toHaveProperty("ARP.pos");
  });

  it("gives the surface of an obstacle, with an AIXM curve in its ring", () => {
    const { features } = toGeoJson(
      readMessage("donlon-2025/DN_OBS.NEW_5_temp_rig_polygon-geometry_0_airports_3_FIRs.xml"),
    );
    const [rig] = features.filter(({ geometry }) => geometry !== null);
    expect(ring(rig)).toHaveLength(5);
    expect(ring(rig)[0]).toEqual([-30.00900514, 57.2082142]);
    expect(rig?.properties["@geometry"]).toBe("part[0].horizontalProjection_surfaceExtent");
  });

  it("gives every volume of an airspace as a feature, and says where its limits are", () => {
    const { features } = toGeoJson(
      messageOf(airspaceXml(limit(1000) + surfaceXml(SQUARE), limit(2000) + surfaceXml(SQUARE))),
    );
    expect(features.map(({ properties }) => properties["@geometry"])).toEqual([
      "geometryComponent[0].theAirspaceVolume.horizontalProjection",
      "geometryComponent[1].theAirspaceVolume.horizontalProjection",
    ]);
    expect(features[1]?.properties).toHaveProperty(
      "geometryComponent[1].theAirspaceVolume.upperLimit",
      { uom: "FT", value: "2000" },
    );
  });

  it("gives the gml:id of the feature, which links in the same file lead to", () => {
    const { features } = toGeoJson(messageOf(featureXml("Route", "", "ROUTE_1")));
    expect(features[0]?.properties).toMatchObject({ "@id": "ROUTE_1", id: "ROUTE_1-1" });
    expectTypeOf<AixmProperties["@id"]>().toEqualTypeOf<string | undefined>();
  });

  it("gives a time slice without a geometry as a feature without one", () => {
    const { features } = toGeoJson(
      messageOf(featureXml("Route", "<aixm:designatorNumber>7</aixm:designatorNumber>")),
    );
    expect(features).toHaveLength(1);
    expect(features[0]?.geometry).toBeNull();
    expect(features[0]?.properties).not.toHaveProperty("@geometry");
  });

  it("keeps null for a property without a value", () => {
    const { features } = toGeoJson(
      messageOf(featureXml("AirportHeliport", '<aixm:name xsi:nil="true"/>')),
    );
    expect(features[0]?.properties).toHaveProperty("name", null);
  });

  it("can be written as JSON without a loss, for every file", () => {
    for (const file of ["donlon-2025/Donlon_Route.xml", "donlon-2025/Donlon_EADD_Runway.xml"]) {
      const result = toGeoJson(readMessage(file));
      expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    }
  });
});

describe("reference systems", () => {
  it("does not guess that of a geometry without a srsName", () => {
    const message = messageOf(airspaceXml(surfaceXml(SQUARE, "")));
    expect(() => toGeoJson(message)).toThrow(/srsName/);
    const { features } = toGeoJson(message, { srsName: "urn:ogc:def:crs:EPSG::4326" });
    expect(ring(features[0])[0]).toEqual([10, 50]);
  });

  it("takes the longitude first where the srsName says so", () => {
    const { features } = toGeoJson(messageOf(airspaceXml(surfaceXml(SQUARE, "EPSG:4326"))));
    expect(ring(features[0])[0]).toEqual([50, 10]);
  });

  it("passes other systems to reproject", () => {
    const message = messageOf(airspaceXml(surfaceXml(SQUARE, "urn:ogc:def:crs:EPSG::32610")));
    expect(() => toGeoJson(message)).toThrow(CoordinatesError);
    const { features } = toGeoJson(message, { reproject: ([x = 0, y = 0]) => [x / 10, y / 10] });
    expect(ring(features[0])[0]).toEqual([5, 1]);
  });
});

describe("what cannot be converted", () => {
  const border = '<gml:curveMember xlink:href="urn:uuid:border"/>';
  const message = messageOf(airspaceXml(surfaceXml(border), surfaceXml(SQUARE)));

  it("throws by default", () => {
    expect(() => toGeoJson(message)).toThrow(CoordinatesError);
  });

  it("is reported, and the rest is converted", () => {
    const reports: ToGeoJsonReport[] = [];
    const { features } = toGeoJson(message, {
      errors: "report",
      onReport: (report) => reports.push(report),
    });
    expect(features.map(({ geometry }) => geometry?.type)).toEqual([undefined, "Polygon"]);
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({
      path: "hasMember[0].timeSlice[0].geometryComponent[0].theAirspaceVolume.horizontalProjection",
      message: expect.stringContaining("urn:uuid:border"),
      error: expect.any(CoordinatesError),
    });
    expect(reports[0]?.feature?.kind).toBe("Airspace");
  });

  it("needs onReport to be reported", () => {
    expect(() => toGeoJson(message, { errors: "report" })).toThrow(TypeError);
  });

  it("is left out without a report when errors are ignored", () => {
    const reports: ToGeoJsonReport[] = [];
    const onReport = (report: ToGeoJsonReport) => reports.push(report);
    const ignored = toGeoJson(message, { errors: "ignore" });
    expect(ignored).toEqual(toGeoJson(message, { errors: "report", onReport: () => {} }));
    expect(toGeoJson(message, { errors: "ignore", onReport })).toEqual(ignored);
    expect(reports).toEqual([]);
  });

  it("takes the same values of errors as parseAixm", () => {
    type ReadOptions = NonNullable<Parameters<typeof parseAixm>[2]>;
    expectTypeOf<ToGeoJsonOptions["errors"]>().toEqualTypeOf<ReadOptions["errors"]>();
  });

  it("reports a member that is not in the message", () => {
    const reports: ToGeoJsonReport[] = [];
    const onReport = (report: ToGeoJsonReport) => reports.push(report);
    const linked = messageOf("");
    const [member] = linked.hasMember;
    const { features } = toGeoJson(
      { ...linked, hasMember: [{ ...member, href: "urn:uuid:else" }, {}] },
      { onReport },
    );
    expect(features).toEqual([]);
    expect(reports).toEqual([
      { path: "hasMember[0]", message: 'the link to "urn:uuid:else" is not followed' },
      { path: "hasMember[1]", message: "there is no feature in the member" },
    ]);
  });

  it("reports what is not in the result, also without errors", () => {
    const reports: string[] = [];
    const curve = `<gml:curveMember><aixm:Curve gml:id="k"><gml:segments><gml:GeodesicString>
      <gml:posList>50 10 50 11 51 11 50 10</gml:posList></gml:GeodesicString></gml:segments>
      <aixm:horizontalAccuracy uom="M">1</aixm:horizontalAccuracy></aixm:Curve></gml:curveMember>`;
    toGeoJson(messageOf(airspaceXml(surfaceXml(curve))), {
      onReport: ({ message: text }) => reports.push(text),
    });
    expect(reports).toEqual([expect.stringContaining("horizontalAccuracy")]);
  });
});
