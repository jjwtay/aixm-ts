import { describe, expect, it } from "vitest";

import { edgePath } from "../src/index.js";

const SQUARE = [
  [0, 0],
  [100, 0],
  [100, 100],
  [0, 100],
  [0, 0],
] as const;
const points = (data: string) =>
  [...data.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);

const ticksAt = (spacing: number) => edgePath(SQUARE, "ticks", { spacing }).split("M").length - 1;

describe("edgePath", () => {
  it.each(["ticks", "hatched", "stippled", "band"] as const)(
    "keeps %s inside of the area, whichever way it goes around",
    (edge) => {
      for (const ring of [SQUARE, SQUARE.toReversed()]) {
        const found = points(edgePath(ring, edge, { width: 8 }));
        expect(found.length).toBeGreaterThan(8);
        for (const [x, y] of found) {
          expect(Math.min(x, y)).toBeGreaterThanOrEqual(-1.01);
          expect(Math.max(x, y)).toBeLessThanOrEqual(101.01);
        }
      }
    },
  );

  it("goes around a hole on its outside", () => {
    const found = points(edgePath(SQUARE, "band", { width: 8, isHole: true })).flat();
    expect(Math.min(...found)).toBe(-8);
    expect(Math.max(...found)).toBe(108);
  });

  it("has nothing for a plain line, or without a length", () => {
    expect(edgePath(SQUARE, "line")).toBe("");
    expect(edgePath([], "ticks")).toBe("");
    expect(
      edgePath(
        [
          [1, 1],
          [1, 1],
        ],
        "hatched",
      ),
    ).toBe("");
  });

  it("repeats by the spacing", () => {
    expect(ticksAt(10)).toBe(40);
    expect(ticksAt(20)).toBe(20);
  });

  it("does not hang on a spacing that is not usable", () => {
    expect(() => edgePath(SQUARE, "ticks", { spacing: 0 })).toThrow(RangeError);
    expect(() => edgePath(SQUARE, "ticks", { spacing: Number.NaN })).toThrow(RangeError);
  });

  it("leaves out positions that are not finite", () => {
    expect(
      edgePath(
        [
          [0, 0],
          [Number.NaN, 1],
          [10, 0],
          [10, 10],
        ],
        "ticks",
      ),
    ).not.toContain("NaN");
  });
});
