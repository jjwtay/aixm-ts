import { parseAixm } from "@aixm-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { toGeoJson, type ToGeoJsonOptions, type ToGeoJsonReport } from "../src/index.js";
import { messageOf, URN_4326 } from "./messages.js";

const JUNE = new Date("2020-06-01T00:00:00Z");
const NIL = 'xsi:nil="true"';

interface Slice {
  readonly interpretation?: string;
  readonly begin?: string;
  readonly end?: string;
  readonly content: string;
}

const timeXml = ({ interpretation, begin = "2020-01-01", end }: Slice) =>
  interpretation === "PERMDELTA"
    ? `<gml:TimeInstant gml:id="t"><gml:timePosition>${begin}</gml:timePosition></gml:TimeInstant>`
    : `<gml:TimePeriod gml:id="t"><gml:beginPosition>${begin}</gml:beginPosition>
       <gml:endPosition${end === undefined ? ' indeterminatePosition="unknown"/>' : `>${end}</gml:endPosition>`}</gml:TimePeriod>`;

const boundsXml = (srsName: string) =>
  `<gml:boundedBy><gml:Envelope srsName="${srsName}"><gml:lowerCorner>0 0</gml:lowerCorner>
   <gml:upperCorner>1 1</gml:upperCorner></gml:Envelope></gml:boundedBy>`;

/** An airport with the UUID `uuid`, and these time slices. */
function airport(uuid: string, slices: readonly Slice[], bounds = ""): string {
  const identifier =
    uuid === "" ? "" : `<gml:identifier codeSpace="urn:uuid:">${uuid}</gml:identifier>`;
  return `<aixm:AirportHeliport gml:id="a${uuid}">${identifier}${bounds}${slices
    .map(
      (slice, index) => `<aixm:timeSlice><aixm:AirportHeliportTimeSlice gml:id="s${index}">
      <gml:validTime>${timeXml(slice)}</gml:validTime>
      <aixm:interpretation>${slice.interpretation ?? "BASELINE"}</aixm:interpretation>
      ${slice.content}</aixm:AirportHeliportTimeSlice></aixm:timeSlice>`,
    )
    .join("")}</aixm:AirportHeliport>`;
}

const name = (text: string) => `<aixm:name>${text}</aixm:name>`;
const arp = (pos: string, srsName: string | undefined = URN_4326) =>
  `<aixm:ARP><aixm:ElevatedPoint gml:id="p" ${srsName === "" ? "" : `srsName="${srsName}"`}>
   <gml:pos>${pos}</gml:pos></aixm:ElevatedPoint></aixm:ARP>`;

const permanent: Slice = { content: name("base") + arp("50 10") };
const temporary: Slice = { interpretation: "TEMPDELTA", end: "2020-07-01", content: arp("51 11") };

function convert(members: readonly string[], options: ToGeoJsonOptions = {}) {
  const reports: ToGeoJsonReport[] = [];
  const { features } = toGeoJson(messageOf(...members), {
    date: JUNE,
    onReport: (report) => reports.push(report),
    ...options,
  });
  return { features, reports };
}

/** A message with `member`, read by `parseAixm`. */
const read = (member: string) =>
  parseAixm(
    `<m:AIXMBasicMessage gml:id="m" xmlns:m="http://www.aixm.aero/schema/5.1.1/message"
     xmlns:aixm="http://www.aixm.aero/schema/5.1.1" xmlns:gml="http://www.opengis.net/gml/3.2">
     <m:hasMember>${member}</m:hasMember></m:AIXMBasicMessage>`,
    fastXmlParserAdapter,
  );

describe("toGeoJson with a date", () => {
  it("gives the state of a feature in the place of its time slices", () => {
    const { features, reports } = convert([airport("u", [permanent, temporary])]);
    expect(features).toEqual([
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [11, 51] },
        properties: expect.objectContaining({
          "@type": "AirportHeliport",
          "@identifier": "u",
          "@geometry": "ARP",
          "@changes": ["ARP"],
          interpretation: "SNAPSHOT",
          name: "base",
        }),
      },
    ]);
    expect(reports).toEqual([]);
  });

  it("gives the baseline after the change has ended, without @changes", () => {
    const { features } = convert([airport("u", [permanent, temporary])], {
      date: new Date("2020-07-01T00:00:00Z"),
    });
    expect(features.map(({ geometry }) => geometry)).toEqual([
      { type: "Point", coordinates: [10, 50] },
    ]);
    expect(features[0]?.properties).not.toHaveProperty("@changes");
  });

  it("gives every time slice without a date, as before", () => {
    const message = messageOf(airport("u", [permanent, temporary]));
    const { features } = toGeoJson(message);
    expect(features.map(({ properties }) => properties.interpretation)).toEqual([
      "BASELINE",
      "TEMPDELTA",
    ]);
    expect(features[1]?.properties).not.toHaveProperty("@changes");
  });

  it("puts the members of one feature together, in the place of the first", () => {
    const members = [
      airport("ABC", [permanent]),
      airport("other", [permanent]),
      airport("abc", [temporary]),
    ];
    const { features } = convert(members);
    expect(features.map(({ properties }) => properties["@identifier"])).toEqual(["ABC", "other"]);
    expect(features[0]?.geometry).toEqual({ type: "Point", coordinates: [11, 51] });
  });

  it("does not put features without an identifier together", () => {
    expect(convert([airport("", [permanent]), airport("", [permanent])]).features).toHaveLength(2);
  });

  it("has no geometry when a change takes it away", () => {
    const { features } = convert([
      airport("u", [permanent, { ...temporary, content: `<aixm:ARP ${NIL}/>` }]),
    ]);
    expect(features).toEqual([
      expect.objectContaining({
        geometry: null,
        properties: expect.objectContaining({ ARP: null, "@changes": ["ARP"] }),
      }),
    ]);
  });

  it("names a property once that two changes have", () => {
    const { features } = convert([airport("u", [permanent, temporary, temporary])]);
    expect(features[0]?.properties["@changes"]).toEqual(["ARP"]);
  });

  it("goes by the reference system of the member that a geometry is from", () => {
    const { features } = convert([
      airport("u", [{ content: arp("50 10", "") }], boundsXml(URN_4326)),
      airport(
        "u",
        [{ ...temporary, content: name("now") }],
        boundsXml("urn:ogc:def:crs:OGC:1.3:CRS84"),
      ),
    ]);
    expect(features[0]?.geometry).toEqual({ type: "Point", coordinates: [10, 50] });
    const changed = convert([
      airport("u", [{ content: arp("50 10", "") }], boundsXml(URN_4326)),
      airport(
        "u",
        [{ ...temporary, content: arp("11 51", "") }],
        boundsXml("urn:ogc:def:crs:OGC:1.3:CRS84"),
      ),
    ]);
    expect(changed.features[0]?.geometry).toEqual({ type: "Point", coordinates: [11, 51] });
  });

  it("reports a geometry where it is in the message", () => {
    const { reports } = convert(
      [airport("u", [permanent]), airport("u", [{ ...temporary, content: arp("51 500") }])],
      { errors: "report" },
    );
    expect(reports.map(({ path }) => path)).toEqual(["hasMember[1].timeSlice[0].ARP"]);
  });

  it("leaves out a feature that has no baseline then, and reports it", () => {
    const { features, reports } = convert([
      airport("u", [temporary]),
      airport("later", [{ ...permanent, begin: "2021-01-01" }]),
    ]);
    expect(features).toEqual([]);
    expect(reports).toEqual([
      expect.objectContaining({
        path: "hasMember[0]",
        message: "no baseline is valid at 2020-06-01T00:00:00.000Z: the feature is left out",
      }),
      expect.objectContaining({ path: "hasMember[1]" }),
    ]);
  });

  it("reports a permanent change that the baseline does not have", () => {
    const { features, reports } = convert([
      airport("u", [
        permanent,
        { interpretation: "PERMDELTA", begin: "2020-05-01", content: name("new") },
      ]),
    ]);
    expect(features[0]?.properties.name).toBe("base");
    expect(reports).toEqual([
      expect.objectContaining({
        path: "hasMember[0].timeSlice[1]",
        message: expect.stringContaining("newer than the baseline"),
      }),
    ]);
  });

  it("throws on a time that it cannot read, or reports it", () => {
    const members = [airport("u", [{ ...permanent, begin: "20010-11-01" }])];
    expect(() => convert(members)).toThrow(RangeError);
    const { features, reports } = convert(members, { errors: "report" });
    expect(features).toEqual([]);
    expect(reports).toEqual([
      expect.objectContaining({
        path: "hasMember[0]",
        message: expect.stringContaining("20010-11-01"),
      }),
    ]);
  });

  it("throws on a date that is not valid, whatever errors is", () => {
    const options = { date: new Date("nonsense"), errors: "ignore" } as const;
    expect(() => toGeoJson(messageOf(), options)).toThrow(RangeError);
  });

  it("takes the members of two messages", () => {
    const data = read(airport("u", [permanent]));
    const notam = read(airport("u", [temporary]));
    if (data.version !== "5.1.1" || notam.version !== "5.1.1") {
      throw new Error("another version");
    }
    const message = {
      ...data.message,
      hasMember: [...data.message.hasMember, ...notam.message.hasMember],
    };
    expect(toGeoJson(message, { date: JUNE }).features[0]?.properties["@changes"]).toEqual(["ARP"]);
  });
});
