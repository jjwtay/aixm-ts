/** What is generated: one types package and one parser module per AIXM version. */

import type { ImportedSchema } from "./entry-schema.ts";

/** An AIXM version to generate types and a parser for. */
export interface GenerateTarget {
  /** The directory under `packages/`, and the name of the generated modules. */
  readonly name: string;
  /** The npm name of the types package. */
  readonly packageName: string;
  /** The schemas to generate from, with all that they import. */
  readonly schemas: readonly ImportedSchema[];
  /** The `kind` of single elements, by `{namespace}name`; the others have their name. */
  readonly kindNames: Readonly<Record<string, string>>;
  /** What the kinds of all elements of a namespace begin with, as `prefix:name`. */
  readonly kindPrefixes: Readonly<Record<string, string>>;
  /** The warnings of the schema that are accepted; see `warnings.ts`. */
  readonly knownWarnings: readonly string[];
}

/** The generated modules of a target, relative to the repository root. */
export interface TargetFiles {
  readonly types: string;
  readonly parser: string;
}

/**
 * `gml:GenericMetaData` holds any text and elements. Its text is kept, whatever the
 * warning says, in `content`. GML 3.2 deprecates it.
 */
const GENERIC_META_DATA =
  'complexType "GenericMetaDataType": mixed content in an extension is not supported; text between child elements is not modelled';

/** Kinds for the geometries of AIXM that have the name of one of GML, which can be in their place. */
function geometryKinds(namespace: string): Readonly<Record<string, string>> {
  return Object.fromEntries(
    ["Point", "Curve", "Surface"].map((name) => [`{${namespace}}${name}`, `aixm:${name}`]),
  );
}

export const TARGETS: readonly GenerateTarget[] = [
  {
    name: "aixm511",
    packageName: "@aixm-ts/aixm511",
    schemas: [
      {
        namespace: "http://www.aixm.aero/schema/5.1.1/message",
        location: "http://www.aixm.aero/schema/5.1.1/message/AIXM_BasicMessage.xsd",
      },
      {
        // The revisions share the namespace. This one has all that the earlier ones have.
        // Revision o adds only the GNSS extension, whose schemas state no terms, and
        // aixm.aero does not let CI download them.
        namespace: "http://www.aixm.aero/schema/5.1.1/event",
        location: "http://www.aixm.aero/schema/5.1.1/event/version_5.1.1-n/Event_Features.xsd",
      },
      {
        // Version 1 of Event, for AIXM 5.1 and published again for 5.1.1. Files still use it.
        namespace: "http://www.aixm.aero/schema/5.1/event",
        location: "http://www.aixm.aero/schema/5.1.1/event/version_5.1-e/Event_Features.xsd",
      },
    ],
    kindNames: geometryKinds("http://www.aixm.aero/schema/5.1.1"),
    kindPrefixes: { "http://www.aixm.aero/schema/5.1/event": "event51" },
    knownWarnings: [GENERIC_META_DATA],
  },
  {
    // Without Event: EUROCONTROL has published none for AIXM 5.2.
    name: "aixm52",
    packageName: "@aixm-ts/aixm52",
    schemas: [
      {
        namespace: "http://www.aixm.aero/schema/5.2/message",
        location: "http://www.aixm.aero/schema/5.2/5.2.0/message/AIXM_BasicMessage.xsd",
      },
    ],
    kindNames: geometryKinds("http://www.aixm.aero/schema/5.2"),
    kindPrefixes: {},
    knownWarnings: [GENERIC_META_DATA],
  },
];

/** The targets called `names`, or all of them when there are none. Throws on a name no target has. */
export function selectTargets(
  names: readonly string[],
  targets: readonly GenerateTarget[] = TARGETS,
): readonly GenerateTarget[] {
  if (names.length === 0) {
    return targets;
  }
  return names.map((name) => {
    const target = targets.find((candidate) => candidate.name === name);
    if (target === undefined) {
      const all = targets.map((candidate) => candidate.name).join(", ");
      throw new Error(`Unknown target "${name}": expected one of ${all}`);
    }
    return target;
  });
}

/** Where the modules of `target` are written. */
export function targetFiles(target: GenerateTarget): TargetFiles {
  return {
    types: `packages/${target.name}/src/generated/${target.name}.ts`,
    parser: `packages/parser/src/generated/${target.name}.xml.ts`,
  };
}
