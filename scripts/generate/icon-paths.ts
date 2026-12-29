/** Reads an icon of AIXM, an SVG file of a drawing program, as a flat list of paths. */
import {
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlAdapter,
  type XmlElement,
} from "@xmlez/adapter";

type Matrix = readonly [number, number, number, number, number, number];
type Attributes = Readonly<Record<string, string>>;

/** A path with the colors that it has in the file. */
export interface IconPath {
  readonly data: string;
  readonly fill?: string;
  readonly fillRule?: "evenodd";
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly dashes?: readonly number[];
  readonly matrix?: Matrix;
}

export interface Icon {
  readonly grid: readonly [width: number, height: number];
  readonly paths: readonly IconPath[];
}

const numbers = (text: string): number[] =>
  (text.match(/-?[\d.]+(?:e[-+]?\d+)?/gi) ?? []).map(Number);
const short = (value: number): number => Number(value.toFixed(3));

/** The declarations of the classes of a style sheet such as `.fil0 {fill:none}`. */
function classesOf(css: string): Map<string, Map<string, string>> {
  return new Map(
    [...css.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)].map(([, name = "", body = ""]) => [
      name,
      new Map(
        body.split(";").map((one) => {
          const [key = "", value = ""] = one.split(":");
          return [key.trim(), value.trim()] as const;
        }),
      ),
    ]),
  );
}

/** The path that a shape is. Throws for what is not a shape that the icons are known to have. */
function dataOf(name: string, attributes: Attributes): string {
  const value = (key: string): number => short(Number(attributes[key] ?? 0));
  switch (name) {
    case "path":
      return attributes["d"] ?? "";
    case "line":
      return `M${value("x1")} ${value("y1")}L${value("x2")} ${value("y2")}`;
    case "polygon":
    case "polyline": {
      const points = numbers(attributes["points"] ?? "").map(short);
      const pairs = points.flatMap((x, index) =>
        index % 2 === 0 ? [`${x} ${points[index + 1]}`] : [],
      );
      return `M${pairs.join("L")}${name === "polygon" ? "Z" : ""}`;
    }
    case "circle":
    case "ellipse": {
      const [rx, ry] = name === "circle" ? [value("r"), value("r")] : [value("rx"), value("ry")];
      const arc = (width: number): string => `a${rx} ${ry} 0 1 0 ${short(width)} 0`;
      return `M${short(value("cx") - rx)} ${value("cy")}${arc(2 * rx)}${arc(-2 * rx)}Z`;
    }
    case "rect": {
      const [x, y, width, height] = [value("x"), value("y"), value("width"), value("height")];
      const [rx, ry] = [Math.min(value("rx"), width / 2), Math.min(value("ry"), height / 2)].map(
        short,
      ) as [number, number];
      if (rx === 0 || ry === 0) {
        return `M${x} ${y}h${width}v${height}h${-width}Z`;
      }
      const [across, down] = [short(width - 2 * rx), short(height - 2 * ry)];
      const corner = (dx: number, dy: number): string => `a${rx} ${ry} 0 0 1 ${dx} ${dy}`;
      return [
        `M${short(x + rx)} ${y}h${across}${corner(rx, ry)}v${down}${corner(-rx, ry)}`,
        `h${short(-across)}${corner(-rx, -ry)}v${short(-down)}${corner(rx, -ry)}Z`,
      ].join("");
    }
    default:
      throw new Error(`<${name}> is not a shape that can be converted to a path`);
  }
}

function matrixOf(transform: string | undefined): Matrix | undefined {
  if (transform === undefined) {
    return undefined;
  }
  const values = numbers(transform.replace(/^\s*matrix/, ""));
  if (!/^\s*matrix\([^)]*\)\s*$/.test(transform) || values.length !== 6) {
    throw new Error(`the transform "${transform}" is not one matrix`);
  }
  return values.map((one) => Number(one.toFixed(6))) as unknown as Matrix;
}

const isPainted = (color: string | undefined): color is string =>
  color !== undefined && color !== "none";

const textIn = (element: XmlElement): string =>
  getChildren(element)
    .map((node) => (isXmlText(node) ? node["#text"] : textIn(node)))
    .join("");

/** Reads the SVG file `xml`. Throws when it has something that has no path, such as a bitmap. */
export function readIcon(xml: string, adapter: XmlAdapter): Icon {
  const [root] = adapter.parse(xml.replace(/<!DOCTYPE[^>]*>/, ""));
  let classes = new Map<string, Map<string, string>>();
  const paths: IconPath[] = [];

  function visit(element: XmlElement): void {
    const name = getTagName(element);
    const attributes = getAttributes(element);
    if (name === "metadata") {
      return;
    }
    if (name === "style") {
      classes = classesOf(textIn(element));
      return;
    }
    if (name === "svg" || name === "g" || name === "defs") {
      if (name === "g" && (attributes["transform"] ?? attributes["style"]) !== undefined) {
        throw new Error("a <g> with a transform or a style cannot be converted");
      }
      for (const child of getChildren(element)) {
        if (!isXmlText(child)) {
          visit(child);
        }
      }
      return;
    }
    const data = dataOf(name, attributes);
    const style = new Map(
      (attributes["class"] ?? "").split(/\s+/).flatMap((one) => [...(classes.get(one) ?? [])]),
    );
    const [fill, stroke] = [style.get("fill") ?? "#000000", style.get("stroke")];
    const matrix = matrixOf(attributes["transform"]);
    const dashes = numbers(style.get("stroke-dasharray") ?? "");
    // The files have `evenodd` for all, which only counts for a path with several parts.
    const isEvenOdd = style.get("fill-rule") !== "nonzero" && (data.match(/m/gi)?.length ?? 0) > 1;
    if (isPainted(fill) || isPainted(stroke)) {
      paths.push({
        data: data.replace(/\s+/g, " ").trim(),
        ...(isPainted(fill) && { fill, ...(isEvenOdd && { fillRule: "evenodd" as const }) }),
        ...(isPainted(stroke) && { stroke, strokeWidth: Number(style.get("stroke-width") ?? 1) }),
        ...(isPainted(stroke) && dashes.length > 0 && { dashes }),
        ...(matrix && { matrix }),
      });
    }
  }

  visit(root);
  const [, , width = 0, height = 0] = numbers(getAttributes(root)["viewBox"] ?? "");
  if (!(width > 0 && height > 0) || paths.length === 0) {
    throw new Error("the icon has no size, or nothing in it");
  }
  return { grid: [width, height], paths };
}
