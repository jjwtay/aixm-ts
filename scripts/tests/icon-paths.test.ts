import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, it } from "vitest";

import { ICON_NAMES } from "../generate/icon-names.ts";
import { readIcon } from "../generate/icon-paths.ts";

const svg = (content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 20"><defs><style><![CDATA[
    .fil0 {fill:#111}
    .fil1 {fill:none}
    .fil2 {fill:#222;fill-rule:nonzero}
    .str0 {stroke:#333;stroke-width:0.5;stroke-dasharray:1 2}
  ]]></style></defs><g id="a">${content}</g></svg>`;
const pathsOf = (content: string) => readIcon(svg(content), adapter).paths;

const turned = (transform: string) =>
  pathsOf(`<rect class="fil0" transform="${transform}" width="1" height="1"/>`);

describe("readIcon", () => {
  it("reads the size and the colors of the classes", () => {
    expect(readIcon(svg('<rect class="fil1 str0" width="4" height="3"/>'), adapter)).toEqual({
      grid: [10, 20],
      paths: [{ data: "M0 0h4v3h-4Z", stroke: "#333", strokeWidth: 0.5, dashes: [1, 2] }],
    });
  });

  it.each([
    ['<line x1="1" y1="2" x2="3" y2="4"', "M1 2L3 4"],
    ['<polygon points="1,2 3,4 5,6 "', "M1 2L3 4L5 6Z"],
    ['<polyline points="1,2 3,-4"', "M1 2L3 -4"],
    ['<circle cx="5" cy="5" r="2"', "M3 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z"],
    ['<ellipse cx="5" cy="5" rx="2" ry="1"', "M3 5a2 1 0 1 0 4 0a2 1 0 1 0 -4 0Z"],
  ])("converts %s", (shape, data) => {
    expect(pathsOf(`${shape} class="fil0"/>`)).toEqual([{ data, fill: "#111" }]);
  });

  it("makes the corners of a rectangle no larger than it is, as SVG does", () => {
    const [path] = pathsOf('<rect class="fil0" width="8" height="4" rx="3" ry="9"/>');
    expect(path?.data).toBe(
      "M3 0h2a3 2 0 0 1 3 2v0a3 2 0 0 1 -3 2h-2a3 2 0 0 1 -3 -2v0a3 2 0 0 1 3 -2Z",
    );
  });

  it("keeps the rule for what is inside where it counts", () => {
    const data = 'd="M0 0h4v4z M1 1h2v2z"';
    expect(pathsOf(`<path class="fil0" ${data}/>`)[0]?.fillRule).toBe("evenodd");
    expect(pathsOf(`<path class="fil2" ${data}/>`)[0]?.fillRule).toBeUndefined();
  });

  it("keeps a matrix, and throws for what it does not know", () => {
    expect(turned("matrix(0 -1 1 0 2 3)")[0]?.matrix).toEqual([0, -1, 1, 0, 2, 3]);
    expect(() => turned("rotate(3)")).toThrow(/rotate/);
    expect(() => pathsOf("<image/>")).toThrow(/image/);
    expect(() => pathsOf('<g transform="scale(2)"/>')).toThrow(/<g>/);
    expect(() => pathsOf("")).toThrow(/nothing/);
  });
});

describe("ICON_NAMES", () => {
  it("has a file for each icon, and each feature once", () => {
    const folder = new URL("../../icons/github.com/aixm/symbols/features/", import.meta.url);
    expect(readdirSync(fileURLToPath(folder)).toSorted()).toEqual(
      Object.keys(ICON_NAMES).toSorted(),
    );
    const names = Object.values(ICON_NAMES);
    expect(new Set(names).size).toBe(names.length);
  });
});
