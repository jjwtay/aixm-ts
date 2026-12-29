/** Generates a target's TypeScript types from its schema with `@xmlez/xsd-codegen`. */
import path from "node:path";

import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { generateTypesFromXsd } from "@xmlez/xsd-codegen";

import { DOWNLOADED_SCHEMAS, downloadedSchema, schemaCacheDir } from "./downloaded-schemas.ts";
import { entrySchema } from "./entry-schema.ts";
import { withoutReadAgain } from "./read-again.ts";
import type { GenerateTarget } from "./targets.ts";
import { vendoredSchemaLoader } from "./vendored-schemas.ts";
import { checkWarnings } from "./warnings.ts";

/** Reads a schema from its committed copy, or downloads one that has none. */
function schemaLoader(root: string): (location: string) => Promise<string> {
  const vendored = vendoredSchemaLoader(path.join(root, "schemas"));
  return async (location) => {
    const sha256 = DOWNLOADED_SCHEMAS[location];
    return sha256 === undefined
      ? vendored(location)
      : downloadedSchema(location, sha256, schemaCacheDir(root));
  };
}

/** The types module of `target`. Throws when its schema has a warning that is not known. */
export async function generateTypesModule(target: GenerateTarget, root: string): Promise<string> {
  const entry = `${target.name}.xsd`;
  const load = schemaLoader(root);
  const locations: string[] = [];
  const { code, diagnostics } = await generateTypesFromXsd(entry, {
    adapter: fastXmlParserAdapter,
    kindNames: target.kindNames,
    kindPrefixes: target.kindPrefixes,
    // Lets a parser leave out the extensions of others: see `tolerant.ts` of the parser.
    openGroups: true,
    load: async (location) => {
      locations.push(location);
      return location === entry ? entrySchema(target.schemas) : load(location);
    },
  });
  checkWarnings(entry, withoutReadAgain(diagnostics, locations), target.knownWarnings);
  return code;
}
