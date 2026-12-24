import { readFileSync } from "node:fs";

import { parseAixm } from "@aixm-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { toGeoJson, type ToGeoJsonReport } from "../src/index.js";
import { FIXTURES, URN_4326 } from "./messages.js";

function convert(file: string) {
  const xml = readFileSync(new URL(`mapping-5.2/${file}`, FIXTURES), "utf8");
  const reports: ToGeoJsonReport[] = [];
  const { features } = toGeoJson(parseAixm(xml, fastXmlParserAdapter).message, {
    srsName: URN_4326,
    errors: "report",
    onReport: (report) => reports.push(report),
  });
  return { features, reports };
}

describe("toGeoJson with AIXM 5.2", () => {
  it("converts the location of an airspace volume, which AIXM 5.2 adds", () => {
    const { features, reports } = convert("AIXM-538_AirspaceActivity_5.2_output.xml");
    expect(features.filter(({ geometry }) => geometry !== null)).toMatchObject([
      {
        geometry: { type: "Point", coordinates: [-92.1805283, 34.6776728] },
        properties: {
          "@type": "Airspace",
          "@geometry": "geometryComponent[0].theAirspaceVolume.location",
        },
      },
    ]);
    expect(reports).toEqual([]);
  });

  it("converts circles, and reports surfaces that are not valid", () => {
    const { features, reports } = convert("AIXM-589_ElevatedGeometry_5.2_output.xml");
    const [circle, ...more] = features.filter(({ geometry }) => geometry !== null);
    expect(more).toEqual([]);
    expect(circle?.geometry).toMatchObject({ type: "LineString" });
    expect(circle?.properties["@geometry"]).toMatch(/centreline$/);
    // A ring of one position, and a sphere.
    expect(reports.map(({ path }) => path.replace(/.*\./, ""))).toEqual([
      "horizontalProjection",
      "extent",
    ]);
  });
});
