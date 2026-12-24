/** Every file of others is read and written again without a loss. */
import type { XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { aixm51Namespaces } from "../src/aixm511.js";
import { buildAixm, parseAixm } from "../src/index.js";
import { contentOf } from "./content.js";
import { fixtures, readFixture } from "./fixtures.js";

/** Where a program finds the schemas: no part of the data, and not kept. */
const isSchemaLocation = (part: string) => part.includes("}schemaLocation=");
/** The reason why an element has no value. See the README: it is reported, and lost. */
const isNilReason = (part: string) => part.includes(" nilReason=");
const nilReasons = (parts: readonly string[]) => parts.filter(isNilReason).length;

/** The names of AIXM 5.1 as those of 5.1.1, in which it is written again. */
const asAixm511 = (part: string) =>
  Object.entries(aixm51Namespaces).reduce(
    (text, [from, to]) => text.replaceAll(`{${from}}`, `{${to}}`),
    part,
  );

describe.each(fixtures)("%s", (file) => {
  const xml = readFixture(file);
  const reports: XmlReadReport[] = [];
  const document = parseAixm(xml, adapter, { onReport: (report) => reports.push(report) });
  const built = buildAixm(document, adapter);
  const written = contentOf(xml).map(asAixm511).toSorted();

  it("has a feature in every member", () => {
    const features = document.message.hasMember.map((member) => member.AbstractAIXMFeature);
    expect(features.length).toBeGreaterThan(0);
    expect(features).not.toContain(undefined);
  });

  it("is written again with all that it had", () => {
    const expected = written.filter((part) => !isSchemaLocation(part) && !isNilReason(part));
    expect(contentOf(built).filter((part) => !isNilReason(part))).toEqual(expected);
    expect(parseAixm(built, adapter)).toStrictEqual(document);
  });

  it("reports every nilReason that is lost, and nothing else", () => {
    expect(reports.filter(({ name }) => name !== "nilReason")).toEqual([]);
    expect(reports).toHaveLength(nilReasons(written) - nilReasons(contentOf(built)));
  });
});
