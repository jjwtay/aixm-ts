/** Generates the module of the icons of AIXM from the copies in `icons/`. */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

import { ICON_NAMES } from "./icon-names.ts";
import { readIcon } from "./icon-paths.ts";

/** Where the module is written, relative to the repository root. */
export const ICONS_MODULE = "packages/symbols/src/generated/aixm-icons.ts";

const FOLDER = "icons/github.com/aixm/symbols/features";

const HEADER = `/**
 * The icons of AIXM, by the names of the features. Written by \`npm run generate\` from the files of
 * https://github.com/aixm/symbols. Do not edit.
 *
 * Copyright (c) 2024, aixm. BSD 3-Clause License: see THIRD-PARTY-NOTICES.md.
 */
import type { PathElement } from "../internal/symbol-of.js";

export interface AixmIcon {
  /** The three letters of the feature. */
  readonly code: string;
  readonly grid: readonly [width: number, height: number];
  readonly paths: readonly PathElement[];
}

export const AIXM_ICONS: ReadonlyMap<string, AixmIcon> = /* @__PURE__ */ new Map<string, AixmIcon>([
`;

export async function generateIconsModule(root: string): Promise<string> {
  const entries = await Promise.all(
    Object.entries(ICON_NAMES).map(async ([code, name]) => {
      const file = path.join(root, FOLDER, code, `${code}.svg`);
      try {
        const icon = readIcon(await readFile(file, "utf16le"), fastXmlParserAdapter);
        return `  ${JSON.stringify([name, { code, ...icon }])},\n`;
      } catch (error) {
        throw new Error(`cannot convert the icon ${file}`, { cause: error });
      }
    }),
  );
  return `${HEADER}${entries.join("")}]);\n`;
}
