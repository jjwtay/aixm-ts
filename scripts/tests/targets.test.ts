import { describe, expect, it } from "vitest";

import { type GenerateTarget, selectTargets, targetFiles, TARGETS } from "../generate/targets.ts";

function target(name: string): GenerateTarget {
  return {
    name,
    packageName: `@aixm-ts/${name}`,
    schemas: [],
    kindNames: {},
    kindPrefixes: {},
    knownWarnings: [],
  };
}

const targets = [target("a"), target("b")];

describe("selectTargets", () => {
  it("selects every target when none is named", () => {
    expect(selectTargets([])).toEqual(TARGETS);
    expect(selectTargets([], targets)).toEqual(targets);
  });

  it("selects the named targets", () => {
    expect(selectTargets(["b"], targets).map(({ name }) => name)).toEqual(["b"]);
  });

  it.each(["aixm511", "aixm52"])("knows %s", (name) => {
    expect(selectTargets([name])).toHaveLength(1);
  });

  it("throws on a name that is not a target", () => {
    expect(() => selectTargets(["c"], targets)).toThrow(/Unknown target "c".*a, b/);
  });
});

describe("targetFiles", () => {
  it("puts the types in their package and the parser in that of the parsers", () => {
    expect(targetFiles(target("a"))).toEqual({
      types: "packages/a/src/generated/a.ts",
      parser: "packages/parser/src/generated/a.xml.ts",
    });
  });
});
