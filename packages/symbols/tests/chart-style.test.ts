import { describe, expect, expectTypeOf, it } from "vitest";

import type { AixmProperties } from "@aixm-ts/geojson";

import { type ChartFeature, type ChartStyle, chartStyle } from "../src/index.js";

const volume = {
  upperLimit: { uom: "FL", value: "245" },
  upperLimitReference: "STD",
  lowerLimit: { uom: "FT", value: "2500" },
  lowerLimitReference: "MSL",
};
const airspace = (type: string | null, more: object = {}) =>
  chartStyle({ "@type": "Airspace", type, ...more });

describe("chartStyle", () => {
  it.each([
    ["FIR", "ticks", "solid"],
    ["UIR", "ticks", "solid"],
    ["TMA", "line", "solid"],
    ["CTA", "line", "solid"],
    ["CTR", "line", "dashed"],
    ["ADV", "line", "dashed"],
    ["ATZ", "line", "dashed"],
    ["P", "hatched", "solid"],
    ["R", "hatched", "solid"],
    ["D", "hatched", "solid"],
    ["TSA", "hatched", "solid"],
    ["ADIZ", "stippled", "solid"],
    ["OTHER:X", "line", "solid"],
    [null, "line", "solid"],
  ])("draws the airspace %s with the edge %s, %s", (type, edge, line) => {
    const style = airspace(type);
    expect(style?.edge).toBe(edge);
    expect(style?.dashes.length === 0 ? "solid" : "dashed").toBe(line);
    expect(style?.fillOpacity).toBe(0);
  });

  it.each([
    ["A", "band"],
    ["C", "band"],
    ["E", "band"],
    ["F", "line"],
    ["G", "ticks"],
  ])("draws the class %s with the edge %s", (classification, edge) => {
    expect(airspace("TMA", { class: [{ classification }] })?.edge).toBe(edge);
  });

  it("has a color of its own for class A, and a paler and wider band for class E", () => {
    const [a, c, e] = ["A", "C", "E"].map((classification) =>
      airspace("CTA", { class: [{ classification }] }),
    );
    expect(a?.color).not.toBe(c?.color);
    expect(e!.edgeOpacity).toBeLessThan(c!.edgeOpacity);
    expect(e!.edgeWidth).toBeGreaterThan(c!.edgeWidth);
  });

  it("does not choose between several classes", () => {
    const style = airspace("TMA", { class: [{ classification: "C" }, { classification: "D" }] });
    expect(style?.edge).toBe("line");
    expect(style?.text).toContain("C/D");
  });

  it("writes the type, the name, the class and the limits of the volume", () => {
    const style = airspace("TMA", {
      name: "DONLON",
      designator: "EATMA",
      class: [{ classification: "C" }],
      "@geometry": "geometryComponent[1].theAirspaceVolume.horizontalProjection",
      geometryComponent: [{}, { theAirspaceVolume: volume }],
    });
    expect(style?.text).toBe("TMA DONLON C\nFL 245\n2500 ft MSL");
    expect(style?.label).toBe("Terminal control area DONLON, class C, 2500 ft MSL to FL 245");
  });

  it("writes a part of an area as the area", () => {
    expect(airspace("TMA_P", { name: "WEST" })).toMatchObject({
      text: "TMA WEST",
      label: "Part of a terminal control area WEST",
    });
  });

  it("takes the properties of @aixm-ts/geojson", () => {
    expectTypeOf<AixmProperties>().toExtend<ChartFeature>();
  });

  it("writes the designator of a restricted area", () => {
    expect(airspace("R", { designator: "EAR1", name: "BRAVO" })).toMatchObject({
      text: "EAR1",
      label: "Restricted area EAR1",
    });
  });

  it.each([
    [{ upperLimit: { value: "UNL" } }, "UNL"],
    [{ lowerLimit: { value: "GND" } }, "GND"],
    [{ lowerLimit: { uom: "FT", value: "0" }, lowerLimitReference: "SFC" }, "GND"],
    [{ upperLimit: { uom: "M", value: "300" }, upperLimitReference: "SFC" }, "300 m AGL"],
    [{ upperLimit: null }, undefined],
  ])("writes the limit %j", (theAirspaceVolume, text) => {
    const style = airspace(null, {
      "@geometry": "geometryComponent[0].theAirspaceVolume.horizontalProjection",
      geometryComponent: [{ theAirspaceVolume }],
    });
    expect(style?.text).toBe(text ?? "");
  });

  it("draws a route segment with the name of its route and its limits", () => {
    const style = chartStyle({
      "@type": "RouteSegment",
      ...volume,
      routeFormed: { href: "urn:uuid:a", title: "UA4" },
    });
    expect(style).toMatchObject({
      edge: "line",
      dashes: [],
      text: "UA4\nFL 245\n2500 ft MSL",
      label: "Route segment UA4, 2500 ft MSL to FL 245",
    });
  });

  it("draws the surfaces of an aerodrome", () => {
    expect(chartStyle({ "@type": "RunwayElement" })?.fillOpacity).toBe(1);
    expect(chartStyle({ "@type": "TaxiwayElement" })?.fillOpacity).toBeLessThan(1);
    expect(chartStyle({ "@type": "ApronElement" })?.fillOpacity).toBeLessThan(1);
  });

  it("is undefined where the charts have no line or area", () => {
    expect(chartStyle({ "@type": "Unit" })).toBeUndefined();
    expect(chartStyle({})).toBeUndefined();
  });

  it("takes other colors", () => {
    expect(chartStyle({ "@type": "Airspace" }, { colors: { lines: "navy" } })?.color).toBe("navy");
    expectTypeOf(chartStyle).returns.toEqualTypeOf<ChartStyle | undefined>();
  });
});
