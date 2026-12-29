/** Which packages the site documents, and where their source is linked. */
import type { ApiPackageEntry } from "./model.ts";

/** The packages the site documents, in sidebar order: every package. */
export const API_PACKAGES: readonly ApiPackageEntry[] = [
  { name: "@aixm-ts/parser", slug: "parser", dir: "packages/parser" },
  { name: "@aixm-ts/geojson", slug: "geojson", dir: "packages/geojson" },
  { name: "@aixm-ts/symbols", slug: "symbols", dir: "packages/symbols" },
  { name: "@aixm-ts/aixm511", slug: "aixm511", dir: "packages/aixm511" },
  { name: "@aixm-ts/aixm52", slug: "aixm52", dir: "packages/aixm52" },
];

/** The repository the site links to. */
export const REPOSITORY = "https://github.com/jjwtay/aixm-ts";
