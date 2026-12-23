import { describe, expect, it } from "vitest";

import { withoutReadAgain } from "../generate/read-again.ts";

const A = "http://example.com/a.xsd";
const duplicate = { location: A, message: 'Duplicate type "{urn:a}T"' };
const other = { location: A, message: "mixed content is not supported" };

describe("withoutReadAgain", () => {
  it("leaves out the duplicates of a schema that was read twice", () => {
    expect(withoutReadAgain([duplicate, other], [A, A])).toEqual([other]);
  });

  it("keeps those of a schema that was read once", () => {
    expect(withoutReadAgain([duplicate], [A, "http://example.com/b.xsd"])).toEqual([duplicate]);
  });

  it("keeps a real duplicate in a schema that was read twice", () => {
    // One warning of the first reading, and two of the second.
    expect(withoutReadAgain([duplicate, duplicate, duplicate], [A, A])).toEqual([
      duplicate,
      duplicate,
    ]);
  });

  it("keeps other warnings, however often the schema was read", () => {
    expect(withoutReadAgain([other], [A, A])).toEqual([other]);
  });
});
