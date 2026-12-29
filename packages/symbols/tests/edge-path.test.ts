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

/** What is drawn one after the other: each tick, line, dot or side. */
const pieces = (data: string) => data.split(/(?=M)/).filter((piece) => piece !== "");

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

  describe("within a box", () => {
    const RINGS = {
      square: SQUARE,
      "square the other way": SQUARE.toReversed(),
      // Sides that are shorter than what is repeated, as those of an arc.
      circle: Array.from({ length: 721 }, (_, index) => {
        const angle = ((index % 720) * Math.PI) / 360;
        return [50 + 60 * Math.cos(angle), 50 + 60 * Math.sin(angle)] as const;
      }),
    };
    const BOX = [20, -10, 60, 30] as const;
    /** Whether a piece may touch the box: false when all of it is on one side. */
    function reaches(piece: string): boolean {
      const found = points(piece);
      const xs = found.map(([x]) => x);
      const ys = found.map(([, y]) => y);
      return (
        Math.max(...xs) >= BOX[0] &&
        Math.min(...xs) <= BOX[2] &&
        Math.max(...ys) >= BOX[1] &&
        Math.min(...ys) <= BOX[3]
      );
    }

    it.each(
      Object.entries(RINGS).flatMap(([name, ring]) =>
        (["ticks", "hatched", "stippled", "band"] as const).flatMap((edge) =>
          [false, true].map((isHole) => ({ name, ring, edge, isHole })),
        ),
      ),
    )("draws $edge of a $name as without it, hole: $isHole", ({ ring, edge, isHole }) => {
      const options = { width: 8, spacing: 5, isHole };
      const all = pieces(edgePath(ring, edge, options));
      const some = pieces(edgePath(ring, edge, { ...options, within: BOX }));
      expect(all.filter((piece) => some.includes(piece))).toEqual(some);
      expect(all.filter(reaches).filter((piece) => !some.includes(piece))).toEqual([]);
      expect(some.length).toBeGreaterThan(0);
      expect(some.length).toBeLessThan(all.length);
    });

    it("has nothing when the edge is elsewhere", () => {
      for (const edge of ["ticks", "hatched", "stippled", "band"] as const) {
        expect(edgePath(SQUARE, edge, { within: [45, 45, 55, 55] })).toBe("");
        expect(edgePath(SQUARE, edge, { within: [500, 0, 600, 100] })).toBe("");
      }
    });

    it("does not take longer for an edge that is long outside of it", () => {
      const far = 1e9;
      const long = [
        [0, 0],
        [far, 0],
        [far, far],
        [0, far],
        [0, 0],
      ] as const;
      const found = edgePath(long, "hatched", { within: [1000, 0, 1256, 256] });
      expect(pieces(found).length).toBeGreaterThan(40);
      expect(pieces(found).length).toBeLessThan(60);
    });
  });
});
