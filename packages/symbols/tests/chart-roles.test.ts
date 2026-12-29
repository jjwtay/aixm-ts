import { describe, expect, it } from "vitest";

import { chartRoles } from "../src/index.js";

const at = (href: string, reportingATC?: string, more: object = {}) => ({
  reportingATC,
  ...more,
  pointChoice_fixDesignatedPoint: { href },
});
const segment = (start: object, end: object) => ({ "@type": "RouteSegment", start, end });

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

  it("passes over what is missing", () => {
    expect(
      chartRoles([{}, { "@type": "RouteSegment", start: null }, segment({}, at("#x"))]).size,
    ).toBe(0);
  });
});
