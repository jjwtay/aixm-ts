/**
 * Measures our built packages: the size of what an application bundles, and the
 * speed with a large message. Run `npm run build` first.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { toGeoJson } from "@aixm-ts/geojson";
import { buildAixm, parseAixm } from "@aixm-ts/parser";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { rolldown } from "rolldown";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/** 4.9 MB of AIXM 5.1.1, always the same commit, so that reports can be compared. */
const FILE =
  "https://raw.githubusercontent.com/aixm/Donlon_2022/25ebf8fdeaf662093d478d4f1184a243fa5e59de/Donlon.xml";
const RUNS = 7;

const XML = 'export { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";';
const BUNDLES = {
  "parser, any version": 'export { parseAixm } from "@aixm-ts/parser";',
  "parser, AIXM 5.1.1 only": 'export { parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";',
  "parser, GeoJSON and XML reader": `export { parseAixm } from "@aixm-ts/parser"; export { toGeoJson } from "@aixm-ts/geojson"; ${XML}`,
};

async function sizeOf(code) {
  const entry = path.join(ROOT, "entry-of-measure.js");
  const bundle = await rolldown({
    input: entry,
    plugins: [
      {
        name: "entry",
        resolveId: (id) => (id === entry ? entry : null),
        load: (id) => (id === entry ? code : null),
      },
    ],
  });
  const { output } = await bundle.generate({ minify: true });
  const text = output.map((chunk) => chunk.code ?? "").join("");
  return `${(text.length / 1e6).toFixed(2)} MB, ${Math.round(gzipSync(text).length / 1000)} KB gzipped`;
}

/** The large message, downloaded once. */
async function largeMessage() {
  const cache = path.join(ROOT, "node_modules/.cache/compare-libraries/Donlon.xml");
  try {
    return await readFile(cache, "utf8");
  } catch {
    const response = await fetch(FILE);
    if (!response.ok) {
      throw new Error(`${response.status} for ${FILE}`);
    }
    const xml = await response.text();
    await mkdir(path.dirname(cache), { recursive: true });
    await writeFile(cache, xml);
    return xml;
  }
}

/** The median time of `task`. */
function medianOf(task) {
  const times = Array.from({ length: RUNS }, () => {
    const start = performance.now();
    task();
    return performance.now() - start;
  });
  return `${Math.round(times.toSorted((a, b) => a - b)[Math.floor(RUNS / 2)])} ms`;
}

console.log("## Size, minified");
for (const [name, code] of Object.entries(BUNDLES)) {
  console.log(`${name}: ${await sizeOf(code)}`);
}

const xml = await largeMessage();
const document = parseAixm(xml, adapter);
const options = { errors: "report", onReport: () => {} };
console.log(
  `\n## Speed, the median of ${RUNS} runs in Node.js ${process.version}, with ${(xml.length / 1e6).toFixed(1)} MB and ${document.message.hasMember.length} members`,
);
console.log(`XML reader alone: ${medianOf(() => adapter.parse(xml))}`);
console.log(`parseAixm, with the XML reader: ${medianOf(() => parseAixm(xml, adapter))}`);
console.log(`buildAixm: ${medianOf(() => buildAixm(document, adapter))}`);
console.log(`toGeoJson: ${medianOf(() => toGeoJson(document.message, options))}`);
