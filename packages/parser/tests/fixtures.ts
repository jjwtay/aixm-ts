/** Files written by other programs. The README next to them says where they are from. */
import { readdirSync, readFileSync } from "node:fs";

const FOLDER = new URL("./fixtures/", import.meta.url);

/** The names of the files, with their folders: `"donlon-2025/a.xml"`. */
export const fixtures: readonly string[] = readdirSync(FOLDER, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap(({ name }) => readdirSync(new URL(`${name}/`, FOLDER)).map((file) => `${name}/${file}`))
  .filter((file) => file.endsWith(".xml"));

export const readFixture = (name: string): string => readFileSync(new URL(name, FOLDER), "utf8");
