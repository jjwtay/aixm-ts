/**
 * Lists the libraries that could compete with ours: those that are known, with
 * their state, and what npm and GitHub find. Reads only. Needs `gh` to be logged in.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** Libraries that a comparison has read. `npm` is there when the package exists. */
const KNOWN = [
  { npm: "@aixm-ts/parser", repo: "jjwtay/aixm-ts" },
  { repo: "devladpopov/aixm-parser" },
  { repo: "Appforge-Solution/notam-kit" },
  { npm: "thrust-wasm" },
  { npm: "@miikad/aixm-reader" },
  { repo: "openAIP/openaip-aixm-to-geojson" },
  { npm: "@mrfentmen/aixm-mcp" },
  { repo: "rodoni/olayer" },
  // A client for the NOTAM service of the FAA, which returns AIXM as text.
  { npm: "faa-nms-api", repo: "DimaD16/faa-nms-api" },
  // Apps, not libraries.
  { repo: "totop275/aixm-viewer" },
  { repo: "paolosangiovanni/aixm-map-viewer" },
];

const NPM_SEARCHES = ["aixm", "aixm geojson", "digital notam", "notam parser", "gml geojson"];
const GITHUB_SEARCHES = ["aixm", "digital notam"];
const LANGUAGES = ["TypeScript", "JavaScript"];

const run = promisify(execFile);
const day = (date) => (date ?? "").slice(0, 10);

/** The JSON at `url`, or `undefined` when there is none. */
async function json(url) {
  const response = await fetch(url);
  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(`${response.status} for ${url}`);
  }
  return response.json();
}

async function gh(...args) {
  const { stdout } = await run("gh", args, { maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(stdout);
}

async function npmState(name) {
  const [found, downloads] = await Promise.all([
    json(`https://registry.npmjs.org/${name.replace("/", "%2f")}`),
    json(`https://api.npmjs.org/downloads/point/last-month/${name}`),
  ]);
  if (found === undefined) {
    return `npm ${name}: not found`;
  }
  const latest = found["dist-tags"]?.latest;
  const month = downloads?.downloads ?? "unknown";
  return `npm ${name} ${latest}, ${day(found.time?.[latest])}, ${month} downloads in a month, licence ${found.license ?? "not stated"}`;
}

async function repoState(name) {
  const { stargazers_count, pushed_at, license, archived } = await gh("api", `repos/${name}`);
  return `GitHub ${name}: ${stargazers_count} stars, last push ${day(pushed_at)}, licence ${license?.spdx_id ?? "not stated"}${archived ? ", archived" : ""}`;
}

async function searchNpm(text) {
  const url = `https://registry.npmjs.org/-/v1/search?size=15&text=${encodeURIComponent(text)}`;
  const { objects } = await json(url);
  return objects.map(
    ({ package: { name, version, date, description = "" } }) =>
      `${name} ${version}, ${day(date)}: ${description.slice(0, 110)}`,
  );
}

async function searchGitHub(text, language) {
  const fields = "fullName,description,stargazersCount,pushedAt";
  const args = ["search", "repos", text, "--language", language, "-L", "30"];
  const found = await gh(...args, "--json", fields);
  return found.map(
    ({ fullName, description, stargazersCount, pushedAt }) =>
      `${fullName}, ${stargazersCount} stars, ${day(pushedAt)}: ${(description ?? "").slice(0, 110)}`,
  );
}

/** Code with a namespace of AIXM in it, which finds projects that do not say AIXM. */
async function searchCode(language) {
  const args = ["search", "code", "aixm.aero/schema", "--language", language, "-L", "50"];
  const found = await gh(...args, "--json", "repository");
  return [...new Set(found.map(({ repository }) => repository.nameWithOwner))].toSorted();
}

/** Prints what `task` finds. One that fails says so, and the others go on. */
async function section(title, task) {
  const lines = await task().catch((error) => [`FAILED: ${error.message.split("\n")[0]}`]);
  return `## ${title}\n${lines.length === 0 ? "nothing" : lines.join("\n")}\n`;
}

const states = KNOWN.flatMap(({ npm, repo }) => [
  ...(npm === undefined ? [] : [() => npmState(npm)]),
  ...(repo === undefined ? [] : [() => repoState(repo)]),
]).map((state) => () => state().then((line) => [line]));
const known = await Promise.all(
  states.map((state) => state().catch((error) => [`FAILED: ${error.message.split("\n")[0]}`])),
);
console.log(`## Known\n${known.flat().join("\n")}\n`);
console.log(
  (
    await Promise.all(NPM_SEARCHES.map((text) => section(`npm: ${text}`, () => searchNpm(text))))
  ).join("\n"),
);
// One after the other: GitHub allows few searches in a minute.
for (const language of LANGUAGES) {
  for (const text of GITHUB_SEARCHES) {
    console.log(await section(`GitHub: ${text}, ${language}`, () => searchGitHub(text, language)));
  }
  console.log(await section(`GitHub code, ${language}`, () => searchCode(language)));
}
