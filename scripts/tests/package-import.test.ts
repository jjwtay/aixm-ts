import { describe, expect, it } from "vitest";

import { usePackageImport } from "../generate/package-import.ts";

describe("usePackageImport", () => {
  it("replaces the relative import of the types module with the package name", () => {
    const code =
      'import type * as $aixm511 from "../../../aixm511/src/generated/aixm511.js";\nexport {};\n';
    expect(
      usePackageImport(code, "../../../aixm511/src/generated/aixm511.js", "@aixm-ts/aixm511"),
    ).toBe('import type * as $aixm511 from "@aixm-ts/aixm511";\nexport {};\n');
  });

  it("throws when the import is missing", () => {
    expect(() => usePackageImport("export {};\n", "./types.js", "@aixm-ts/aixm511")).toThrow(
      /expected exactly one import of "\.\/types\.js", found 0/,
    );
  });

  it("throws when the import appears more than once", () => {
    const line = 'import type * as $a from "./types.js";\n';
    expect(() => usePackageImport(line + line, "./types.js", "@aixm-ts/aixm511")).toThrow(
      /found 2/,
    );
  });
});
