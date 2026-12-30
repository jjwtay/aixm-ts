import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import * as features from "../src/features.js";
import * as main from "../src/index.js";

describe("the entry point features", () => {
  it("has what works with messages, the same as the main one", () => {
    expect(Object.keys(features).toSorted()).toEqual([
      "gmlIdOf",
      "indexFeatures",
      "stateAt",
      "timeSlicesAt",
    ]);
    expect(features.stateAt).toBe(main.stateAt);
    expect(features.timeSlicesAt).toBe(main.timeSlicesAt);
    expect(features.indexFeatures).toBe(main.indexFeatures);
  });

  it("does not load a parser", () => {
    for (const file of [
      "features",
      "internal/links",
      "internal/state",
      "internal/time-slices",
      "internal/time",
    ]) {
      const source = readFileSync(new URL(`../src/${file}.ts`, import.meta.url), "utf8");
      const loaded = [...source.matchAll(/^(?:import|export) (?!type )[^;]*from "(.*)"/gm)];
      for (const [, from] of loaded) {
        expect(from).toMatch(/^\.\/(?:internal\/)?(?:links|state|time-slices|time)\.js$/);
      }
    }
  });
});
