import { describe, expect, it } from "vitest";

import { chartRoles } from "../src/index.js";

const at = (href: string, reportingATC?: string, more: object = {}) => ({
  reportingATC,
  ...more,
  pointChoice_fixDesignatedPoint: { href },
});
const segment = (start: object, end: object) => ({ "@type": "RouteSegment", start, end });
/** A link as the files of the FAA have it. */
const path = (kind: string, id: string) =>
  `#/faa:SubscriberFile/faa:Member/aixm:${kind}%5B@gml:id ='${id}'%5D`;

describe("chartRoles", () => {
  it("tells the reporting at the points of the routes, by their identifiers", () => {
    const roles = chartRoles([
      segment(at("urn:uuid:A1", "ON_REQUEST"), at("urn:uuid:b2", "NO_REPORT")),
      segment(at("urn:uuid:a1", "COMPULSORY", { flyOver: "YES", waypoint: "YES" }), {
        reportingATC: "COMPULSORY",
        pointChoice_navaidSystem: { href: "urn:uuid.c3" },
      }),
    ]);
    expect(roles.get("a1")).toEqual({
      reporting: "COMPULSORY",
      isFlyOver: true,
      isWaypoint: true,
    });
    expect(roles.get("b2")).toEqual({});
    expect(roles.get("c3")).toEqual({ reporting: "COMPULSORY" });
  });

  it("keeps the compulsory report whatever the order is", () => {
    const roles = chartRoles([
      segment(at("urn:uuid:a1", "COMPULSORY"), at("urn:uuid:a1", "ON_REQUEST")),
    ]);
    expect(roles.get("a1")?.reporting).toBe("COMPULSORY");
  });

  it("tells the equipment that a navaid draws already", () => {
    const theNavaidEquipment = { href: "urn:uuid:d4" };
    const roles = chartRoles([
      { "@type": "Navaid", navaidEquipment: [{ theNavaidEquipment }, null] },
    ]);
    expect(roles.get("d4")).toEqual({ isEquipment: true });
  });

  describe("with links to a gml:id", () => {
    it.each([
      ["#", "#FIX_1"],
      ["a path", path("DesignatedPoint", "FIX_1")],
      ["a path that is not encoded", "#/aixm:DesignatedPoint[@gml:id='FIX_1']"],
      ["a path that is all encoded", "#/aixm:DesignatedPoint%5b%40gml%3Aid%3D%22FIX_1%22%5d"],
    ])("tells them by # and the id, after %s", (_, href) => {
      const roles = chartRoles([
        { "@type": "DesignatedPoint", "@id": "FIX_1" },
        segment(at(href, "COMPULSORY"), {}),
      ]);
      expect([...roles]).toEqual([["#FIX_1", { reporting: "COMPULSORY" }]]);
    });

    it("tells the equipment of a navaid", () => {
      const theNavaidEquipment = { href: path("TACAN", "TACAN_1") };
      const roles = chartRoles([{ "@type": "Navaid", navaidEquipment: [{ theNavaidEquipment }] }]);
      expect(roles.get("#TACAN_1")).toEqual({ isEquipment: true });
    });

    it.each([
      ["a path without an id", "#/aixm:DesignatedPoint"],
      ["a path that is encoded wrongly", "#/aixm:DesignatedPoint%5B@gml:id='100%'%5D"],
    ])("passes over %s", (_, href) => {
      expect(chartRoles([segment(at(href, "COMPULSORY"), {})]).size).toBe(0);
    });

    it("tells them by an identifier that looks like an id", () => {
      const roles = chartRoles([
        { "@type": "DesignatedPoint", "@id": "a", "@identifier": "#a" },
        segment(at("#a", "COMPULSORY"), {}),
      ]);
      expect([...roles]).toEqual([["#a", { reporting: "COMPULSORY" }]]);
    });

    it("tells them by the identifier of a feature that has one", () => {
      const roles = chartRoles([
        segment(at("#uuid.A1", "COMPULSORY"), at("urn:uuid:a1", undefined, { flyOver: "YES" })),
        { "@type": "DesignatedPoint", "@id": "uuid.A1", "@identifier": "A1" },
      ]);
      expect([...roles]).toEqual([["a1", { reporting: "COMPULSORY", isFlyOver: true }]]);
    });
  });

  it("passes over what is missing", () => {
    expect(
      chartRoles([
        {},
        { "@type": "RouteSegment", start: null },
        segment({}, at("http://example.com/x")),
      ]).size,
    ).toBe(0);
  });
});
