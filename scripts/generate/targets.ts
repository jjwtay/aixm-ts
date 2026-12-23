/** What is generated: one types package and one parser module per AIXM version. */

/** An AIXM version to generate types and a parser for. */
export interface GenerateTarget {
  /** The directory under `packages/`, and the name of the generated modules. */
  readonly name: string;
  /** The npm name of the types package. */
  readonly packageName: string;
  /** The URL of the schema to generate from; it and its imports are read from `schemas/`, or downloaded. */
  readonly schema: string;
  /** The warnings of the schema that are accepted; see `warnings.ts`. */
  readonly knownWarnings: readonly string[];
}

/** The generated modules of a target, relative to the repository root. */
export interface TargetFiles {
  readonly types: string;
  readonly parser: string;
}

/** None yet. AIXM 5.1.1 is the first to come. */
export const TARGETS: readonly GenerateTarget[] = [];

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
