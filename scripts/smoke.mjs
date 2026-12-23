/**
 * Uses the built packages as an application does: every entry point, in plain
 * Node.js. The tests read the sources, and their tools need a newer Node.js than
 * the packages do. Run `npm run build` first.
 *
 * This is JavaScript, since the oldest Node.js of the packages runs no TypeScript.
 */
import assert from "node:assert/strict";
import process from "node:process";

import * as types511 from "@aixm-ts/aixm511";
import * as geojson from "@aixm-ts/geojson";
import * as parser from "@aixm-ts/parser";

const resolved = import.meta.resolve("@aixm-ts/parser");
assert.match(resolved, /\/dist\/index\.js$/, `not the built package: ${resolved}`);

for (const module of [types511, parser, geojson]) {
  assert.equal(typeof module, "object");
}

console.log(`The built packages load in Node.js ${process.version}.`);
