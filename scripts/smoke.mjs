/**
 * Uses the built packages as an application does: every entry point, in plain
 * Node.js. The tests read the sources, and their tools need a newer Node.js than
 * the packages do. Run `npm run build` first.
 *
 * This is JavaScript, since the oldest Node.js of the packages runs no TypeScript.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import process from "node:process";

import * as types511 from "@aixm-ts/aixm511";
import * as types52 from "@aixm-ts/aixm52";
import * as geojson from "@aixm-ts/geojson";
import * as symbols from "@aixm-ts/symbols";
import * as parser from "@aixm-ts/parser";
import { buildAIXMBasicMessage, parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";
import { parseAIXMBasicMessage as parseAIXMBasicMessage52 } from "@aixm-ts/parser/aixm52";
import { stateAt } from "@aixm-ts/parser/features";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";

const resolved = import.meta.resolve("@aixm-ts/parser");
assert.match(resolved, /\/dist\/index\.js$/, `not the built package: ${resolved}`);

for (const module of [types511, types52, geojson]) {
  assert.equal(typeof module, "object");
}

const FIXTURE = "../packages/parser/tests/fixtures/donlon-2025/Donlon_Route.xml";
const message = parseAIXMBasicMessage(
  readFileSync(new URL(FIXTURE, import.meta.url), "utf8"),
  adapter,
);
assert.ok(message.hasMember.length > 0);
assert.deepEqual(parseAIXMBasicMessage(buildAIXMBasicMessage(message, adapter), adapter), message);

const OLD = "../packages/parser/tests/fixtures/donlon-5.1/Donlon_excerpt.xml";
const old = readFileSync(new URL(OLD, import.meta.url), "utf8");
assert.equal(parser.detectAixmVersion(old, adapter), "5.1");
const { hasMember } = parser.parseAixm(old, adapter).message;
const inPieces = [];
for await (const piece of parser.parseAixmStream([old], adapter, { pieceLength: 1 })) {
  inPieces.push(...piece.message.hasMember);
}
assert.deepEqual(inPieces, hasMember);
const feature = hasMember.at(-1).AbstractAIXMFeature;
assert.deepEqual(parser.indexFeatures({ hasMember }).find(feature.identifier.value), [feature]);
assert.ok(parser.timeSlicesAt(feature, new Date()).baseline);
assert.equal(parser.stateAt(feature, new Date()).state.interpretation, "SNAPSHOT");
const rebuilt = parser.buildAixm(parser.parseAixm(old, adapter), adapter);
assert.equal(parser.detectAixmVersion(rebuilt, adapter), "5.1.1");

const NEW = "../packages/parser/tests/fixtures/mapping-5.2/AIXM-586_SupportPCR_5.2_input.xml";
const message52 = parseAIXMBasicMessage52(
  readFileSync(new URL(NEW, import.meta.url), "utf8"),
  adapter,
);
assert.ok(message52.hasMember.length > 0);

const AIRPORT = "../packages/parser/tests/fixtures/donlon-2025/Donlon_EADH_AirportHeliport.xml";
const airport = readFileSync(new URL(AIRPORT, import.meta.url), "utf8");
const { features } = geojson.toGeoJson(parseAIXMBasicMessage(airport, adapter));
assert.ok(features.some(({ geometry }) => geometry?.type === "Point"));

assert.equal(stateAt, parser.stateAt);
const state = geojson.toGeoJson(parseAIXMBasicMessage(airport, adapter), { date: new Date() });
assert.ok(state.features.every(({ properties }) => properties.interpretation === "SNAPSHOT"));
assert.ok(state.features.length > 0);

const { properties } = features.find(({ geometry }) => geometry?.type === "Point");
assert.match(symbols.chartSymbol(properties).svg, /^<svg /);
assert.ok(symbols.aixmIcon(properties).marks.length > 0);
assert.equal(symbols.chartStyle({ "@type": "Airspace", type: "P" }).edge, "hatched");
assert.equal(symbols.chartRoles([]).size, 0);

console.log(`The built packages work in Node.js ${process.version}.`);
