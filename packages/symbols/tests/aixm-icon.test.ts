import { describe, expect, it } from "vitest";

import { aixmIcon, chartSymbol, type SymbolMark } from "../src/index.js";

describe("aixmIcon", () => {
  it("draws the icon of a feature type", () => {
    const icon = aixmIcon("AirportHeliport");
    expect(icon).toMatchObject({ width: 32, height: 32, anchor: [16, 16] });
    expect(icon).toMatchObject({ label: "Airport heliport", key: "aixm/AHP/32" });
    expect(icon?.svg).toMatch(/^<svg /);
    // A white square, and two circles.
    expect(icon?.marks).toHaveLength(3);
  });

  it("takes the properties of a feature too", () => {
    expect(aixmIcon({ "@type": "Airspace" })?.key).toBe(aixmIcon("Airspace")?.key);
  });

  it("takes a size, and keeps the shape", () => {
    expect(aixmIcon("VOR", { size: 48 })).toMatchObject({ height: 48, anchor: [24, 24] });
  });

  it("is undefined for a type without an icon", () => {
    expect(aixmIcon("VerticalStructure")).toBeUndefined();
    expect(aixmIcon("toString")).toBeUndefined();
    expect(aixmIcon({})).toBeUndefined();
  });

  it("has marks that a canvas can draw", () => {
    for (const type of ["Airspace", "Unit", "Azimuth", "MarkerBeacon", "Road"]) {
      for (const mark of aixmIcon(type)?.marks ?? []) {
        expect(mark.data).toMatch(/^M[-\d]/i);
        expect(mark.transform.every(Number.isFinite)).toBe(true);
        expect(mark.fill ?? mark.stroke).toBeDefined();
      }
    }
  });

  it("has marks of the same type as the symbols of charts", () => {
    const marks: (readonly SymbolMark[] | undefined)[] = [
      aixmIcon("VOR")?.marks,
      chartSymbol({ "@type": "VOR" })?.marks,
    ];
    expect(marks.every((one) => one !== undefined && one.length > 0)).toBe(true);
  });
});
