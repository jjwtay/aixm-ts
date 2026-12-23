/**
 * AIXM has no one schema that brings in all of it: that of the messages does not
 * import the Event extension, and an extension is only known when it is loaded.
 * So types are generated from a schema of our own, which imports several.
 */

/** A schema to import, with its target namespace. */
export interface ImportedSchema {
  readonly namespace: string;
  /** Its URL. It and its imports are read from `schemas/`, or downloaded. */
  readonly location: string;
}

/** The text of a schema that imports `schemas` and has nothing else. */
export function entrySchema(schemas: readonly ImportedSchema[]): string {
  const imports = schemas.map(
    ({ namespace, location }) =>
      `  <import namespace="${namespace}" schemaLocation="${location}"/>\n`,
  );
  return `<schema xmlns="http://www.w3.org/2001/XMLSchema">\n${imports.join("")}</schema>\n`;
}
