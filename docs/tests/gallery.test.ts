import { describe, expect, it } from "vitest";

import { ICON_NAMES } from "../../scripts/generate/icon-names.ts";
import * as gallery from "../guide/gallery.ts";

const { areas, icons, ...symbols } = gallery;

describe("the page about the symbols", () => {
  it.each(Object.entries(symbols))("has a different image for each of its %s", (_, items) => {
    expect(items.length).toBeGreaterThan(0);
    expect(new Set(items.map(({ code }) => code)).size).toBe(items.length);
    expect(new Set(items.map(({ svg }) => svg)).size).toBe(items.length);
  });

  it("has every icon", () => {
    expect(icons.map(({ code }) => code).toSorted()).toEqual(Object.values(ICON_NAMES).toSorted());
  });

  it("has an area for every edge", () => {
    expect(new Set(areas.map(({ style }) => style.edge))).toEqual(
      new Set(["line", "ticks", "hatched", "band", "stippled"]),
    );
  });
});
