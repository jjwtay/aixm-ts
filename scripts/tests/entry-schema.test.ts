import { describe, expect, it } from "vitest";

import { entrySchema } from "../generate/entry-schema.ts";

describe("entrySchema", () => {
  it("imports each schema", () => {
    expect(
      entrySchema([
        { namespace: "urn:a", location: "http://example.com/a.xsd" },
        { namespace: "urn:b", location: "http://example.com/b.xsd" },
      ]),
    ).toBe(`<schema xmlns="http://www.w3.org/2001/XMLSchema">
  <import namespace="urn:a" schemaLocation="http://example.com/a.xsd"/>
  <import namespace="urn:b" schemaLocation="http://example.com/b.xsd"/>
</schema>
`);
  });
});
