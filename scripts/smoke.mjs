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
import * as geojson from "@aixm-ts/geojson";
import * as parser from "@aixm-ts/parser";
import { buildAIXMBasicMessage, parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";

const resolved = import.meta.resolve("@aixm-ts/parser");
assert.match(resolved, /\/dist\/index\.js$/, `not the built package: ${resolved}`);

for (const module of [types511, parser, geojson]) {
  assert.equal(typeof module, "object");
}

const FIXTURE = "../packages/parser/tests/fixtures/donlon-2025/Donlon_Route.xml";
const message = parseAIXMBasicMessage(
  readFileSync(new URL(FIXTURE, import.meta.url), "utf8"),
  adapter,
);
assert.ok(message.hasMember.length > 0);
assert.deepEqual(parseAIXMBasicMessage(buildAIXMBasicMessage(message, adapter), adapter), message);

const AIRPORT = "../packages/parser/tests/fixtures/donlon-2025/Donlon_EADH_AirportHeliport.xml";
const airport = readFileSync(new URL(AIRPORT, import.meta.url), "utf8");
const { features } = geojson.toGeoJson(parseAIXMBasicMessage(airport, adapter));
assert.ok(features.some(({ geometry }) => geometry?.type === "Point"));

console.log(`The built packages work in Node.js ${process.version}.`);
