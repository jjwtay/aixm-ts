/** Messages of AIXM 5.1.1 that are written for a test. */
import { parseAIXMBasicMessage } from "../src/aixm511.js";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

export interface SliceXml {
  readonly interpretation?: string;
  readonly sequence?: number;
  readonly correction?: number;
  /** The `validTime` element. */
  readonly time: string;
  /** The name of the airport, and the `gml:id` of the slice. */
  readonly name?: string;
  /** The `featureLifetime` element. */
  readonly lifetime?: string;
  /** The elements after the name. */
  readonly more?: string;
}

export const period = (begin: string, end: string): string =>
  `<gml:validTime><gml:TimePeriod gml:id="t">${begin}${end}</gml:TimePeriod></gml:validTime>`;
export const from = (text: string): string => `<gml:beginPosition>${text}</gml:beginPosition>`;
export const to = (text: string): string => `<gml:endPosition>${text}</gml:endPosition>`;
export const OPEN = '<gml:endPosition indeterminatePosition="unknown"/>';

const numberXml = (name: string, value: number | undefined): string =>
  value === undefined ? "" : `<aixm:${name}>${value}</aixm:${name}>`;

function sliceXml(slice: SliceXml) {
  const { interpretation = "BASELINE", sequence, correction, time, name } = slice;
  const { lifetime = "", more = "" } = slice;
  const nameXml = name === undefined ? "" : `<aixm:name>${name}</aixm:name>`;
  return `<aixm:timeSlice><aixm:AirportHeliportTimeSlice gml:id="${name ?? "unnamed"}">${time}
    <aixm:interpretation>${interpretation}</aixm:interpretation>
    ${numberXml("sequenceNumber", sequence)}${numberXml("correctionNumber", correction)}${lifetime}
    ${nameXml}${more}</aixm:AirportHeliportTimeSlice></aixm:timeSlice>`;
}

/** An airport whose `gml:id` is `uuid.` and its UUID, as is usual. */
export function airportXml(uuid: string, ...slices: readonly SliceXml[]): string {
  return `<aixm:AirportHeliport gml:id="uuid.${uuid}">
    <gml:identifier codeSpace="urn:uuid:">${uuid}</gml:identifier>
    ${slices.map(sliceXml).join("")}</aixm:AirportHeliport>`;
}

/** The XML of a message. */
export function messageXml(...members: readonly string[]): string {
  return `<m:AIXMBasicMessage gml:id="m" xmlns:m="http://www.aixm.aero/schema/5.1.1/message"
      xmlns:aixm="http://www.aixm.aero/schema/5.1.1" xmlns:gml="http://www.opengis.net/gml/3.2">
      ${members.map((xml) => `<m:hasMember>${xml}</m:hasMember>`).join("")}</m:AIXMBasicMessage>`;
}

export function messageOf(...members: readonly string[]) {
  return parseAIXMBasicMessage(messageXml(...members), fastXmlParserAdapter);
}

/** The airports of a message. */
export function airportsOf(message: ReturnType<typeof messageOf>) {
  return message.hasMember.flatMap(({ AbstractAIXMFeature: feature }) =>
    feature?.kind === "AirportHeliport" ? [feature] : [],
  );
}
