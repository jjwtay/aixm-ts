import { describe, expect, expectTypeOf, it } from "vitest";

import { type ChartFeature, chartSymbol, type ChartSymbol, type SymbolMark } from "../src/index.js";

const of = (type: string, properties: object = {}): ChartFeature => ({
  "@type": type,
  ...properties,
});
const labelOf = (type: string, properties: object = {}) => chartSymbol(of(type, properties))?.label;

const part = (metres: number) => ({
  verticalExtent: { uom: "M", value: metres },
  horizontalProjection_location: { elevation: { uom: "M", value: "150" } },
});

describe("chartSymbol", () => {
  it.each([
    ["VOR", "VOR"],
    ["DME", "DME"],
    ["NDB", "NDB"],
    ["TACAN", "TACAN"],
    ["MKR", "Marker beacon"],
    ["VORTAC", "VORTAC"],
    ["VOR_DME", "VOR/DME"],
    ["NDB_DME", "NDB/DME"],
    ["NDB_MKR", "NDB and marker beacon"],
    ["DF", "Radio navigation aid"],
    ["OTHER:NEW", "Radio navigation aid"],
  ])("draws a navaid %s", (type, label) => {
    expect(labelOf("Navaid", { type })).toBe(label);
  });

  it("draws the equipment as the navaid of its type", () => {
    for (const type of ["VOR", "DME", "NDB", "TACAN"]) {
      expect(chartSymbol(of(type))?.key).toBe(chartSymbol(of("Navaid", { type }))?.key);
    }
    expect(labelOf("MarkerBeacon")).toBe("Marker beacon");
  });

  it("fills a compulsory reporting point, and puts a ring around one to fly over", () => {
    const feature = of("Navaid", { type: "VOR_DME" });
    const symbols = [
      chartSymbol(feature),
      chartSymbol(feature, { role: { reporting: "COMPULSORY" } }),
      chartSymbol(feature, { role: { reporting: "ON_REQUEST", isFlyOver: true } }),
      chartSymbol(feature, { role: { reporting: "COMPULSORY", isFlyOver: true } }),
    ];
    expect(new Set(symbols.map((symbol) => symbol?.key)).size).toBe(4);
    expect(new Set(symbols.map((symbol) => symbol?.svg)).size).toBe(4);
    expect(symbols[3]?.label).toBe("VOR/DME, compulsory reporting point, fly-over");
  });

  it("draws a designated point as an intersection, and as a waypoint when it is one", () => {
    const point = of("DesignatedPoint", { designator: "BARIM", type: "ICAO" });
    expect(chartSymbol(point)).toMatchObject({ label: "Significant point", text: "BARIM" });
    expect(chartSymbol(point, { role: { isWaypoint: true } })?.label).toBe("Waypoint");
  });

  it.each([
    [{ controlType: "CIVIL", type: "AD" }, "Civil aerodrome"],
    [{ controlType: "MIL", type: "AH" }, "Military aerodrome"],
    [{ controlType: "JOINT", type: "AD" }, "Joint civil and military aerodrome"],
    [{ controlType: "CIVIL", type: "SPB" }, "Civil water aerodrome"],
    [{ controlType: "MIL", type: "HP" }, "Heliport"],
    [{ controlType: "CIVIL", type: "LS" }, "Landing site"],
    [{ type: "AD" }, "Aerodrome"],
    [{ controlType: null, type: null }, "Aerodrome"],
    [{ controlType: "CIVIL", type: "AD", abandoned: "YES" }, "Abandoned or closed aerodrome"],
    [
      { controlType: "CIVIL", availability: [{ operationalStatus: "CLOSED" }] },
      "Abandoned or closed aerodrome",
    ],
  ])("draws the airport %j", (properties, label) => {
    expect(labelOf("AirportHeliport", properties)).toBe(label);
  });

  it.each([
    ["for a part of the time", { timeInterval: [{ day: "SAT" }] }],
    ["for some of its users", { usage: [{ type: "FORBID" }] }],
  ])("does not draw an airport as closed that is closed %s", (_, only) => {
    const availability = [{ operationalStatus: "CLOSED", ...only }];
    expect(labelOf("AirportHeliport", { controlType: "CIVIL", availability })).toBe(
      "Civil aerodrome",
    );
  });

  describe("with an obstacle", () => {
    const at = { "@geometry": "part[1].horizontalProjection_location" };

    it.each([
      [{}, "Obstacle"],
      [{ lighted: "YES" }, "Lighted obstacle"],
      [{ group: "YES" }, "Group of obstacles"],
      [{ lighted: "YES", group: "YES" }, "Lighted group of obstacles"],
      [{ type: "WINDMILL" }, "Wind turbine"],
      [{ type: "WINDMILL_FARMS", lighted: "YES" }, "Lighted group of wind turbines"],
    ])("draws %j", (properties, label) => {
      expect(labelOf("VerticalStructure", properties)).toBe(label);
    });

    it("goes by the part of the geometry for its height", () => {
      const symbol = chartSymbol(of("VerticalStructure", { ...at, part: [part(400), part(120)] }));
      expect(symbol).toMatchObject({ label: "Obstacle", text: "150 m\n(120 m)" });
    });

    it.each([
      [{ uom: "M", value: 300 }, "Exceptionally high obstacle"],
      [{ uom: "FT", value: 1000 }, "Exceptionally high obstacle"],
      [{ uom: "FT", value: 400 }, "Obstacle"],
      [{ uom: "M", value: "UNL" }, "Obstacle"],
      [null, "Obstacle"],
    ])("draws one of the height %j", (verticalExtent, label) => {
      expect(
        labelOf("VerticalStructure", {
          "@geometry": "part[0].horizontalProjection_location",
          part: [{ verticalExtent }],
        }),
      ).toBe(label);
    });

    it("has its foot on the place", () => {
      const [x, y] = chartSymbol(of("VerticalStructure"), { size: 32 })?.anchor ?? [];
      expect(x).toBe(16);
      expect(y).toBeGreaterThan(20);
    });
  });

  it("turns a holding by its course and the side of its turns", () => {
    const holding = { inboundCourse: 90, turnDirection: "RIGHT" };
    const right = chartSymbol(of("HoldingPattern", holding));
    expect(right?.label).toBe("Holding pattern, inbound 090°, right turns");
    expect(right?.anchor).toEqual([right!.width / 2, right!.height / 2]);
    const left = chartSymbol(of("HoldingPattern", { ...holding, turnDirection: "LEFT" }));
    expect(left?.svg).not.toBe(right?.svg);
    expect(chartSymbol(of("HoldingPattern"))).toBeUndefined();
  });

  it("points a localizer to where aircraft come from", () => {
    const symbol = chartSymbol(of("Localizer", { trueBearing: 90 }));
    expect(symbol?.label).toBe("Localizer, course 090°");
    expect(symbol?.svg).toContain("rotate(270 ");
    expect(labelOf("Localizer")).toBe("Radio navigation aid");
  });

  it.each([
    ["AeronauticalGroundLight", "Aeronautical ground light"],
    ["AirportHotSpot", "Hot spot"],
    ["TouchDownLiftOff", "Helicopter alighting area"],
    ["ApproachLightingSystem", "Light"],
    ["RunwayDirectionLightSystem", "Light"],
    ["RunwayVisualRange", "Runway visual range observation site"],
    ["CheckpointVOR", "VOR check-point"],
  ])("draws a %s", (type, label) => {
    expect(labelOf(type)).toBe(label);
  });

  it("is undefined where the charts have no symbol", () => {
    for (const type of ["Airspace", "Route", "Unit", "toString", "constructor"]) {
      expect(chartSymbol(of(type))).toBeUndefined();
    }
    expect(chartSymbol({})).toBeUndefined();
  });

  it("has the same key for the same image, whatever the name is", () => {
    const [one, two] = ["KAV", "BOR"].map((designator) => chartSymbol(of("VOR", { designator })));
    expect(one?.key).toBe(two?.key);
    expect(one?.svg).toBe(two?.svg);
    expect([one?.text, two?.text]).toEqual(["KAV", "BOR"]);
    expect(chartSymbol(of("VOR"), { size: 20 })?.key).not.toBe(one?.key);
    expect(chartSymbol(of("VOR"), { colors: { lines: "red" } })?.key).not.toBe(one?.key);
  });

  it("scales the image and its marks to the size", () => {
    const symbol = chartSymbol(of("VOR"), { size: 64 });
    expect(symbol).toMatchObject({ width: 64, height: 64, anchor: [32, 32] });
    expect(symbol?.marks[0]?.transform).toEqual([2, 0, 0, 2, 0, 0]);
    expect(symbol?.svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="64"/);
  });

  it("has the same colors in the marks as in the SVG", () => {
    const colors = { lines: "#123456", halo: "none" };
    const symbol = chartSymbol(of("VOR"), { colors });
    expect(symbol?.svg).toContain('stroke="#123456"');
    expect(symbol?.marks.some(({ stroke }) => stroke === "#123456")).toBe(true);
    expect(symbol?.marks.some(({ stroke, fill }) => stroke === "none" || fill === "none")).toBe(
      false,
    );
  });

  it("escapes what the caller gives", () => {
    const svg = chartSymbol(of("VOR"), { colors: { lines: '"><script>' } })?.svg;
    expect(svg).not.toContain("<script>");
  });

  it("keeps every drawing inside of its image", () => {
    const high = { "@geometry": "part[0].horizontalProjection_location", part: [part(400)] };
    const features = [
      of("VerticalStructure", { ...high, lighted: "YES" }),
      of("VerticalStructure", { group: "YES", lighted: "YES" }),
      of("VerticalStructure", { type: "WINDMILL_FARMS", lighted: "YES" }),
      of("AirportHeliport", { controlType: "JOINT" }),
    ];
    for (const feature of features) {
      for (const { data } of chartSymbol(feature)?.marks ?? []) {
        for (const [, x, y] of data.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
          expect(Math.min(Number(x), Number(y))).toBeGreaterThanOrEqual(1);
          expect(Math.max(Number(x), Number(y))).toBeLessThanOrEqual(31);
        }
      }
    }
  });

  it("has types", () => {
    expectTypeOf(chartSymbol).returns.toEqualTypeOf<ChartSymbol | undefined>();
    expectTypeOf<ChartSymbol["marks"]>().toEqualTypeOf<readonly SymbolMark[]>();
  });
});
