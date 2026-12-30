/** The AIXM files of the FAA: AIXM 5.1 in a message of its own. */
import type { XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import {
  buildAixm,
  detectAixmVersion,
  indexFeatures,
  parseAixm,
  parseAixmStream,
  type ParseAixmStreamOptions,
} from "../src/index.js";
import { from, OPEN, period } from "./messages.js";

const NAMESPACES = `xmlns:aixm="http://www.aixm.aero/schema/5.1" xmlns:gml="http://www.opengis.net/gml/3.2"
  xmlns:xlink="http://www.w3.org/1999/xlink"`;

/** A feature as the FAA writes it: without a `gml:identifier`. */
const feature = (kind: string, id: string, content = "") =>
  `<aixm:${kind} gml:id="${id}"><aixm:timeSlice><aixm:${kind}TimeSlice gml:id="${id}_TS">
    ${period(from("2026-12-24T00:00:00.000-05:00"), OPEN)}
    <aixm:interpretation>BASELINE</aixm:interpretation>${content}
    </aixm:${kind}TimeSlice></aixm:timeSlice></aixm:${kind}>`;

const TACAN = "#/faa:SubscriberFile/faa:Member/aixm:TACAN%5B@gml:id ='TACAN_2'%5D";
const NAVAID = feature(
  "Navaid",
  "NAVAID_1",
  `<aixm:designator>BER</aixm:designator><aixm:navaidEquipment><aixm:NavaidComponent gml:id="c">
    <aixm:theNavaidEquipment xlink:href="${TACAN}"/></aixm:NavaidComponent></aixm:navaidEquipment>`,
);
const MEMBERS = [NAVAID, feature("TACAN", "TACAN_2"), feature("Navaid", "NAVAID_3")];

const faaXml = (members: readonly string[], start = "") =>
  `<faa:SubscriberFile gml:id="s" validFrom="2026-12-24T00:00:00.000-05:00" AIXMVersion="AIXM5.1"
    SubscriberFileType="NAV" xmlns:faa="http://www.faa.gov/aixm5.1" ${NAMESPACES}>${start}
    ${members.map((xml) => `<faa:Member>${xml}</faa:Member>`).join("")}</faa:SubscriberFile>`;
/** The same as an ordinary message. */
const plainXml = (members: readonly string[], start = "") =>
  `<m:AIXMBasicMessage gml:id="s" xmlns:m="http://www.aixm.aero/schema/5.1/message" ${NAMESPACES}>${start}
    ${members.map((xml) => `<m:hasMember>${xml}</m:hasMember>`).join("")}</m:AIXMBasicMessage>`;

async function piecesOf(xml: string, options: ParseAixmStreamOptions = {}) {
  const pieces = [];
  for await (const piece of parseAixmStream([xml], adapter, { pieceLength: 1, ...options })) {
    pieces.push(piece);
  }
  return pieces;
}

const texts = (reports: readonly XmlReadReport[]) =>
  reports.map(({ reason, path }) => `${reason} ${path}`);

describe("a file of the FAA", () => {
  it("is read as an ordinary message of AIXM 5.1", () => {
    expect(parseAixm(faaXml(MEMBERS), adapter)).toStrictEqual(
      parseAixm(plainXml(MEMBERS), adapter),
    );
    expect(detectAixmVersion(faaXml(MEMBERS), adapter)).toBe("5.1");
  });

  it("can have no prefix, and one of its own on each member", () => {
    const xml = faaXml(MEMBERS)
      .replace("<faa:SubscriberFile", '<SubscriberFile xmlns="http://www.faa.gov/aixm5.1"')
      .replace("</faa:SubscriberFile>", "</SubscriberFile>")
      .replaceAll("<faa:Member>", '<f:Member xmlns:f="http://www.faa.gov/aixm5.1">')
      .replaceAll("</faa:Member>", "</f:Member>");
    expect(parseAixm(xml, adapter)).toStrictEqual(parseAixm(plainXml(MEMBERS), adapter));
  });

  it("tells what its message has more than an ordinary one", () => {
    const reports: XmlReadReport[] = [];
    parseAixm(faaXml(MEMBERS), adapter, { onReport: (report) => reports.push(report) });
    expect(texts(reports)).toEqual([
      "unknownAttribute /AIXMBasicMessage/@validFrom",
      "unknownAttribute /AIXMBasicMessage/@AIXMVersion",
      "unknownAttribute /AIXMBasicMessage/@SubscriberFileType",
    ]);
  });

  it("is built as an ordinary message of AIXM 5.1.1", () => {
    const document = parseAixm(faaXml(MEMBERS), adapter);
    const xml = buildAixm(document, adapter);
    expect(detectAixmVersion(xml, adapter)).toBe("5.1.1");
    expect(parseAixm(xml, adapter)).toStrictEqual(document);
  });

  it("does not make a message of other elements in the namespace", () => {
    const other = '<faa:Other xmlns:faa="http://www.faa.gov/aixm5.1"/>';
    expect(detectAixmVersion(other, adapter)).toBeUndefined();
    expect(() => parseAixm(other, adapter)).toThrow(/expected an <AIXMBasicMessage>/);
  });
});

describe("parseAixmStream with a file of the FAA", () => {
  const start = "<gml:name>NASR</gml:name>";

  it("gives a piece for each member, with what is in front of them", async () => {
    const pieces = await piecesOf(faaXml(MEMBERS, start));
    expect(pieces.map(({ message }) => message.hasMember.length)).toEqual([1, 1, 1]);
    expect(pieces.map(({ message }) => message.name?.[0]?.value)).toEqual(["NASR", "NASR", "NASR"]);
    expect(pieces.flatMap(({ message }): readonly unknown[] => message.hasMember)).toEqual(
      parseAixm(faaXml(MEMBERS), adapter).message.hasMember,
    );
  });

  it("reports as parseAixm does, once and with the places in the file", async () => {
    const bad = feature("Navaid", "BAD", "<aixm:bad/>");
    const xml = faaXml([...MEMBERS, bad, "<aixm:Nope/>", bad], `${start}<gml:bad/>`);
    const whole: XmlReadReport[] = [];
    const inPieces: XmlReadReport[] = [];
    parseAixm(xml, adapter, { errors: "report", onReport: (report) => whole.push(report) });
    await piecesOf(xml, { errors: "report", onReport: (report) => inPieces.push(report) });
    expect(texts(whole).join()).toContain("/hasMember[5]/Navaid/");
    expect(texts(inPieces).toSorted()).toEqual(texts(whole).toSorted());
  });
});

describe("the links in a file of the FAA", () => {
  it("lead to the features of the message", () => {
    const { message } = parseAixm(faaXml(MEMBERS), adapter);
    const [navaid, tacan] = message.hasMember.map((member) => member.AbstractAIXMFeature);
    const component =
      navaid?.kind === "Navaid" ? navaid.timeSlice[0]?.NavaidTimeSlice.navaidEquipment?.[0] : null;
    const link = component?.NavaidComponent?.theNavaidEquipment;
    expect(link?.href).toBe(TACAN);
    expect(indexFeatures(message).find(link)).toEqual([tacan]);
  });
});
