import type { MapSymbol, MarkTransform, SymbolMark } from "../types.js";

/** A path of a symbol, before it is turned and resized. */
export interface PathElement {
  readonly data: string;
  readonly fill?: string | undefined;
  readonly fillRule?: "evenodd" | undefined;
  readonly stroke?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly dashes?: readonly number[] | undefined;
  /** As `matrix` of SVG has it. */
  readonly matrix?: MarkTransform | undefined;
}

/** What `symbolOf` needs beside the content. */
interface Frame {
  readonly content: readonly PathElement[];
  /** Turns the content around the middle of the grid, clockwise. */
  readonly bearing?: number;
  readonly label: string;
  readonly key: string;
  /** The height in pixels. */
  readonly size: number;
  /** The width and the height that the content is drawn on. */
  readonly grid: readonly [width: number, height: number];
  /** The point of the grid that lies on the place, or its middle. */
  readonly anchor?: readonly [x: number, y: number] | undefined;
}

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};
const escaped = (text: string): string => text.replace(/[&<>"]/g, (one) => ENTITIES[one] ?? one);

export const capitalized = (text: string): string =>
  `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

function attribute(name: string, value: string | number | undefined): string {
  return value === undefined ? "" : ` ${name}="${escaped(String(value))}"`;
}

/** First `inner`, and then `outer`. */
function after(outer: MarkTransform, inner: MarkTransform): MarkTransform {
  const [a, b, c, d, e, f] = outer;
  const [g, h, i, j, k, l] = inner;
  return [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f,
  ];
}

function rotation(degrees: number, x: number, y: number): MarkTransform {
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [cos, sin, -sin, cos, x - x * cos + y * sin, y - x * sin - y * cos];
}

/** A canvas ignores `none`, and would draw with the color that it had before. */
const isShown = (color: string | undefined): color is string =>
  color !== undefined && color.trim().toLowerCase() !== "none";

const svgOf = ({ data, fill, fillRule, stroke, strokeWidth, dashes, matrix }: PathElement) =>
  [
    `<path d="${data}"`,
    attribute("transform", matrix && `matrix(${matrix.join(" ")})`),
    attribute("fill", fill),
    attribute("fill-rule", fillRule),
    attribute("stroke", stroke),
    attribute("stroke-width", strokeWidth),
    attribute("stroke-dasharray", dashes?.join(" ")),
    "/>",
  ].join("");

function markOf(element: PathElement, outer: MarkTransform): SymbolMark {
  const { data, fill, fillRule, stroke, strokeWidth, dashes, matrix } = element;
  return {
    type: "path",
    transform: matrix === undefined ? outer : after(outer, matrix),
    data,
    ...(isShown(fill) && { fill, ...(fillRule && { fillRule }) }),
    ...(isShown(stroke) && { stroke, ...(strokeWidth !== undefined && { strokeWidth }) }),
    ...(dashes && { dashes }),
  };
}

/** A whole image. */
export function symbolOf(frame: Frame): MapSymbol {
  const { bearing = 0, key, size, grid, anchor } = frame;
  const [gridWidth, gridHeight] = grid;
  const content = frame.content.filter(
    ({ data, fill, stroke }) => data !== "" && (isShown(fill) || isShown(stroke)),
  );
  const scale = size / gridHeight;
  const width = gridWidth * scale;
  const [middleX, middleY] = [gridWidth / 2, gridHeight / 2];
  const [x, y] = anchor ?? [middleX, middleY];
  const label = capitalized(frame.label);
  const turn = bearing === 0 ? undefined : `rotate(${bearing} ${middleX} ${middleY})`;
  const scaled: MarkTransform = [scale, 0, 0, scale, 0, 0];
  const outer = bearing === 0 ? scaled : after(scaled, rotation(bearing, middleX, middleY));
  return {
    svg: [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}"`,
      ` viewBox="0 0 ${gridWidth} ${gridHeight}"><title>${escaped(label)}</title>`,
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round"${attribute("transform", turn)}>`,
      `${content.map(svgOf).join("")}</g></svg>`,
    ].join(""),
    marks: content.map((element) => markOf(element, outer)),
    width,
    height: size,
    anchor: [x * scale, y * scale],
    key,
    label,
  };
}
