/** Messages for the tests: files of the parser's tests, and ones written here. */
import { readFileSync } from "node:fs";

import { parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

/** A message of AIXM 5.1.1. */
type Message = ReturnType<typeof parseAIXMBasicMessage>;

export const URN_4326 = "urn:ogc:def:crs:EPSG::4326";

export const FIXTURES = new URL("../../parser/tests/fixtures/", import.meta.url);

export function readMessage(file: string): Message {
  return parseAIXMBasicMessage(readFileSync(new URL(file, FIXTURES), "utf8"), fastXmlParserAdapter);
}

/** A message with `members`, each the XML in a `hasMember`. */
export function messageOf(...members: readonly string[]): Message {
  const xml = `<m:AIXMBasicMessage gml:id="m"
    xmlns:m="http://www.aixm.aero/schema/5.1.1/message" xmlns:aixm="http://www.aixm.aero/schema/5.1.1"
    xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:xlink="http://www.w3.org/1999/xlink"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
    ${members.map((member) => `<m:hasMember>${member}</m:hasMember>`).join("")}</m:AIXMBasicMessage>`;
  return parseAIXMBasicMessage(xml, fastXmlParserAdapter);
}

/** A feature with one time slice that has `content`. */
export function featureXml(kind: string, content: string, id = "f"): string {
  return `<aixm:${kind} gml:id="${id}"><gml:identifier codeSpace="urn:uuid:">uuid-${id}</gml:identifier>
    <aixm:timeSlice><aixm:${kind}TimeSlice gml:id="${id}-1"><gml:validTime/>
    <aixm:interpretation>BASELINE</aixm:interpretation>${content}</aixm:${kind}TimeSlice></aixm:timeSlice></aixm:${kind}>`;
}

/** An airspace of volumes, each given by the XML of its limits and its surface. */
export function airspaceXml(...volumes: readonly string[]): string {
  const components = volumes.map(
    (volume, index) => `<aixm:geometryComponent>
      <aixm:AirspaceGeometryComponent gml:id="c${index}"><aixm:theAirspaceVolume>
      <aixm:AirspaceVolume gml:id="v${index}">${volume}</aixm:AirspaceVolume>
      </aixm:theAirspaceVolume></aixm:AirspaceGeometryComponent></aixm:geometryComponent>`,
  );
  return featureXml("Airspace", components.join(""));
}

/** A surface whose outer ring has these curve members. */
export function surfaceXml(curveMembers: string, srsName: string | undefined = URN_4326): string {
  const srs = srsName === "" ? "" : `srsName="${srsName}"`;
  return `<aixm:horizontalProjection><aixm:Surface gml:id="s" ${srs}><gml:patches><gml:PolygonPatch>
    <gml:exterior><gml:Ring>${curveMembers}</gml:Ring></gml:exterior>
    </gml:PolygonPatch></gml:patches></aixm:Surface></aixm:horizontalProjection>`;
}

export function curveXml(segments: string): string {
  return `<gml:curveMember><gml:Curve gml:id="k"><gml:segments>${segments}</gml:segments></gml:Curve></gml:curveMember>`;
}

/** A square of one degree with its lower left corner at 50 N, 10 E. */
export const SQUARE = curveXml(
  "<gml:GeodesicString><gml:posList>50 10 50 11 51 11 51 10 50 10</gml:posList></gml:GeodesicString>",
);
