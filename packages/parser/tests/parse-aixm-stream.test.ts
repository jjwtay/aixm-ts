/** Reading a message in pieces gives what reading it at once does. */
import { XmlDataError, XmlParseError, type XmlReadReport } from "@xmlez/adapter";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

import {
  type AixmDocument,
  parseAixm,
  parseAixmStream,
  type ParseAixmStreamOptions,
} from "../src/index.js";
import { fixtures, readFixture } from "./fixtures.js";
import { airportXml, from, messageXml, OPEN, period } from "./messages.js";

/** So short that each member is a piece of its own. */
const EACH = { pieceLength: 1 } as const;

async function piecesOf(
  xml: string,
  options: ParseAixmStreamOptions = EACH,
): Promise<readonly AixmDocument[]> {
  const pieces: AixmDocument[] = [];
  for await (const piece of parseAixmStream([xml], adapter, options)) {
    pieces.push(piece);
  }
  return pieces;
}

/** The pieces as one message: what is beside the members is the same in each. */
function joined(pieces: readonly AixmDocument[]): unknown {
  return {
    ...pieces[0],
    message: {
      ...pieces[0]?.message,
      hasMember: pieces.flatMap(({ message }): readonly unknown[] => message.hasMember),
    },
  };
}

const airport = (name: string, more = "") =>
  airportXml(name, { time: period(from("2020-01-01T00:00:00Z"), OPEN), name, more });
const METADATA = `<gml:name>Donlon</gml:name>
  <gml:boundedBy><gml:Envelope srsName="urn:ogc:def:crs:EPSG::4326">
    <gml:lowerCorner>50 -35</gml:lowerCorner><gml:upperCorner>55 -30</gml:upperCorner>
  </gml:Envelope></gml:boundedBy>`;
/** The message with something in front of its members. */
const withStart = (start: string, ...members: readonly string[]) =>
  messageXml(...members).replace('gml/3.2">', `gml/3.2">${start}`);
const THREE = withStart(METADATA, airport("A"), airport("B"), airport("C"));

const texts = (reports: readonly XmlReadReport[]) =>
  reports.map(({ reason, path, message }) => `${reason} ${path} ${message}`).toSorted();

describe("parseAixmStream", () => {
  it.each(fixtures)("gives %s as parseAixm does", async (name) => {
    const xml = readFixture(name);
    const whole = parseAixm(xml, adapter);
    expect(await piecesOf(xml, {})).not.toHaveLength(0);
    expect(joined(await piecesOf(xml))).toEqual(whole);
    expect(joined(await piecesOf(xml, {}))).toEqual(whole);
  });

  it("gives a short message as one piece", async () => {
    expect(await piecesOf(THREE, {})).toEqual([parseAixm(THREE, adapter)]);
    expect(await piecesOf(messageXml())).toEqual([parseAixm(messageXml(), adapter)]);
    expectTypeOf(parseAixmStream).returns.toEqualTypeOf<
      AsyncGenerator<AixmDocument, void, undefined>
    >();
  });

  it("has what is beside the members in each piece", async () => {
    const pieces = await piecesOf(THREE);
    expect(pieces.map(({ message }) => message.hasMember.length)).toEqual([1, 1, 1]);
    for (const { version, message } of pieces) {
      expect(version).toBe("5.1.1");
      expect(message.id).toBe("m");
      expect(message.boundedBy).toEqual(parseAixm(THREE, adapter).message.boundedBy);
    }
  });

  it.each([
    ["5.1", "5.1.1"],
    ["5.2", "5.2"],
  ])("knows the version of each piece of AIXM %s", async (written, version) => {
    const pieces = await piecesOf(THREE.replaceAll("schema/5.1.1", `schema/${written}`));
    expect(pieces.map((piece) => piece.version)).toEqual([version, version, version]);
  });

  it("knows a namespace from the aliases", async () => {
    const xml = THREE.replaceAll("schema/5.1.1/message", "own");
    const namespaceAliases = {
      "http://www.aixm.aero/own": "http://www.aixm.aero/schema/5.1.1/message",
    };
    expect(await piecesOf(xml, { ...EACH, namespaceAliases })).toHaveLength(3);
  });

  it("reads a stream of bytes that is cut anywhere", async () => {
    const bytes = new TextEncoder().encode(THREE.replace("Donlon", "Dønlon"));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let at = 0; at < bytes.length; at += 7) {
          controller.enqueue(bytes.slice(at, at + 7));
        }
        controller.close();
      },
    });
    const names: (string | undefined)[] = [];
    for await (const { message } of parseAixmStream(stream, adapter)) {
      names.push(message.name?.[0]?.value);
    }
    expect(names).toEqual(["Dønlon"]);
  });

  describe("reports", () => {
    const BAD = "<aixm:bad/>";
    it.each([
      ["in members", messageXml(airport("A"), airport("B", BAD), airport("C", BAD + BAD))],
      ["beside the members", withStart("<gml:bad/>", airport("A"), airport("B"))],
      [
        "of an attribute of the message",
        messageXml(airport("A"), airport("B")).replace("<m:AIXMBasicMessage", "$& own='1'"),
      ],
      ["of members left out", messageXml(airport("A"), "<aixm:Nope/>", airport("C"), "<gml:No/>")],
      ["of what is not a member", messageXml(airport("A")).replace("</m:AIXM", "<m:bad/>$&")],
      [
        "of several beside the members",
        withStart("<gml:bad/><gml:bad/>", airport("A"), airport("B")).replace(
          "</m:AIXM",
          "<m:bad/>$&",
        ),
      ],
    ])("once and with the places in the file: %s", async (_, xml) => {
      const whole: XmlReadReport[] = [];
      const inPieces: XmlReadReport[] = [];
      parseAixm(xml, adapter, { errors: "report", onReport: (report) => whole.push(report) });
      await piecesOf(xml, {
        ...EACH,
        errors: "report",
        onReport: (report) => inPieces.push(report),
      });
      expect(whole).not.toHaveLength(0);
      expect(texts(inPieces)).toEqual(texts(whole));
      expect(inPieces.map(({ error }) => error?.path).toSorted()).toEqual(
        whole.map(({ error }) => error?.path).toSorted(),
      );
    });
  });

  describe("errors", () => {
    it("come after the pieces before, with the place in the file", async () => {
      const xml = messageXml(airport("A"), airport("B"), "<aixm:Runway/>");
      const pieces = parseAixmStream([xml], adapter, EACH);
      expect((await pieces.next()).done).toBe(false);
      expect((await pieces.next()).done).toBe(false);
      const error: unknown = await pieces.next().catch((reason: unknown) => reason);
      let whole: unknown;
      try {
        parseAixm(xml, adapter);
      } catch (reason) {
        whole = reason;
      }
      expect(error).toBeInstanceOf(XmlDataError);
      expect(whole).toBeInstanceOf(XmlDataError);
      expect(String(error)).toBe(String(whole));
    });

    it("pass what onReport throws as it is", async () => {
      const own = new Error("enough");
      const reading = piecesOf(messageXml(airport("A"), airport("B", "<aixm:bad/>")), {
        ...EACH,
        onReport: () => {
          throw own;
        },
      });
      await expect(reading).rejects.toBe(own);
    });

    it("reject another document without reading all of it", async () => {
      let given = 0;
      function* endless(): Generator<string> {
        yield '<kml xmlns="http://www.opengis.net/kml/2.2">';
        while (given < 1000) {
          given += 1;
          yield `<Document>${" ".repeat(1000)}</Document>`;
        }
        yield "</kml>";
      }
      const reading = parseAixmStream(endless(), adapter).next();
      await expect(reading).rejects.toThrow("expected an <AIXMBasicMessage>");
      expect(given).toBeLessThan(200);
    });

    it("reject a file that is cut off, and a piece that is too long", async () => {
      await expect(piecesOf(THREE.slice(0, -40))).rejects.toThrow(XmlParseError);
      await expect(piecesOf(THREE, { maxPieceLength: 300 })).rejects.toThrow(XmlParseError);
    });

    it.each([{ pieceLength: 0 }, { pieceLength: Number.NaN }, { maxPieceLength: -1 }])(
      "reject %o",
      async (options) => {
        await expect(piecesOf(THREE, options)).rejects.toThrow(RangeError);
      },
    );
  });

  it("cancels the stream when the caller stops", async () => {
    const cancel = vi.fn<() => void>();
    const stream = new ReadableStream<string>({
      start: (controller) => controller.enqueue(THREE.slice(0, -40)),
      cancel,
    });
    for await (const { message } of parseAixmStream(stream, adapter, EACH)) {
      expect(message.hasMember).toHaveLength(1);
      break;
    }
    expect(cancel).toHaveBeenCalledOnce();
  });
});
