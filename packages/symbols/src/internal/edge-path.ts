import type { ChartEdge, EdgePathOptions } from "../types.js";
import { rounded } from "./drawing.js";

type Position = readonly [x: number, y: number];
type Box = NonNullable<EdgePathOptions["within"]>;

const EVERYWHERE: Box = [
  Number.NEGATIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  Number.POSITIVE_INFINITY,
  Number.POSITIVE_INFINITY,
];

/** A straight part of the edge. */
interface Part {
  readonly from: Position;
  /** One pixel along it. */
  readonly along: Position;
  readonly length: number;
  /** How long the edge is up to here. */
  readonly start: number;
}

/** From where to where along a part it is in `box`, or nearer to it than `reach`. */
function lengthsNear({ from, along, length }: Part, box: Box, reach: number) {
  let [first, last] = [0, length];
  for (const axis of [0, 1] as const) {
    const low = box[axis] - reach - from[axis];
    const high = box[axis === 0 ? 2 : 3] + reach - from[axis];
    const step = along[axis];
    if (step !== 0) {
      first = Math.max(first, Math.min(low / step, high / step));
      last = Math.min(last, Math.max(low / step, high / step));
    } else if (low > 0 || high < 0) {
      return undefined;
    }
  }
  return first <= last ? { first, last } : undefined;
}

/** Walks along an edge: to a length along it, and then into the area. */
class Edge {
  readonly length: number;
  readonly parts: readonly Part[];
  /** 1 when the area is on the right of the way, and -1 when it is on the left. */
  readonly #side: number;

  constructor(positions: readonly Position[], isHole: boolean) {
    const ends = positions.filter((position) => position.every(Number.isFinite));
    const parts: Part[] = [];
    let length = 0;
    let area = 0;
    for (const [index, from] of ends.entries()) {
      const next = ends[index + 1];
      const [x, y] = next ?? ends[0] ?? from;
      area += from[0] * y - x * from[1];
      const long = Math.hypot(x - from[0], y - from[1]);
      if (next !== undefined && long > 0) {
        const along = [(x - from[0]) / long, (y - from[1]) / long] as const;
        parts.push({ from, along, length: long, start: length });
        length += long;
      }
    }
    this.parts = parts;
    this.length = length;
    this.#side = area < 0 === isHole ? 1 : -1;
  }

  #partAt(length: number): Part | undefined {
    let [low, high] = [0, this.parts.length - 1];
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((this.parts[middle]?.start ?? 0) <= length) {
        low = middle;
      } else {
        high = middle - 1;
      }
    }
    return this.parts[low];
  }

  /** The place `inside` pixels into the area from a part, `length` along it. */
  into({ from, along: [x, y] }: Part, length: number, inside: number): Position {
    return [
      from[0] + x * length - y * inside * this.#side,
      from[1] + y * length + x * inside * this.#side,
    ];
  }

  /** The same, for a length along the whole edge. Beyond its end it begins again. */
  at(length: number, inside: number): Position {
    const own = length % this.length;
    const part = this.#partAt(own);
    return part === undefined ? [0, 0] : this.into(part, own - part.start, inside);
  }
}

const written = ([x, y]: Position): string => `${rounded(x)} ${rounded(y)}`;
const DOT = "a1,1,0,1,0,2,0a1,1,0,1,0,-2,0Z";
const dot = ([x, y]: Position): string => `M${written([x - 1, y])}${DOT}`;

/** One tick, slanted line, or column of dots at a length along the edge. */
function repeated(edge: Edge, kind: ChartEdge, length: number, width: number, spacing: number) {
  switch (kind) {
    case "ticks":
      return `M${written(edge.at(length, 0))}L${written(edge.at(length, width))}`;
    case "hatched":
      return `M${written(edge.at(length, 0))}L${written(edge.at(length + width, width))}`;
    default:
      return [
        dot(edge.at(length, width * 0.3)),
        dot(edge.at(length + spacing / 2, width * 0.6)),
        dot(edge.at(length, width * 0.9)),
      ].join("");
  }
}

/**
 * Draws what a chart has along the inside of the edge of an area, which most maps cannot: `edge` of a
 * {@link ChartStyle}. Draw it after the area, with `color` and `edgeOpacity`: `ticks` and `hatched` as
 * lines, and `band` and `stippled` filled.
 *
 * @param positions - The ring of the area in pixels, with its first position again at the end. It can go
 * around either way.
 * @param edge - What to draw.
 * @param options - How far it reaches into the area, how close it is, and which part is needed.
 * @returns The data of an SVG path, which `Path2D` takes too. It is empty for `line`. In a sharp corner
 * it can reach out of the area, so clip it to the area when that matters.
 * @throws A `RangeError` when `spacing` is not a positive number.
 *
 * @example
 * ```ts
 * import { chartStyle, edgePath } from "@aixm-ts/symbols";
 *
 * const style = chartStyle(feature.properties);
 * if (style !== undefined) {
 *   const path = new Path2D(edgePath(ring, style.edge, { width: style.edgeWidth }));
 *   context.globalAlpha = style.edgeOpacity;
 *   context.stroke(path);
 * }
 * ```
 */
export function edgePath(
  positions: readonly (readonly [x: number, y: number])[],
  edge: ChartEdge,
  {
    width = 6,
    spacing = edge === "ticks" ? 24 : 6,
    isHole = false,
    within = EVERYWHERE,
  }: EdgePathOptions = {},
): string {
  if (!(spacing > 0)) {
    throw new RangeError(`spacing has to be a positive number, got ${spacing}`);
  }
  const line = new Edge(edge === "line" ? [] : positions, isHole);
  if (edge === "band") {
    return line.parts
      .filter((part) => lengthsNear(part, within, 2 * width) !== undefined)
      .map((part) =>
        [
          `M${written(line.into(part, 0, 0))}`,
          written(line.into(part, part.length, 0)),
          written(line.into(part, part.length, width)),
          `${written(line.into(part, 0, width))}Z`,
        ].join("L"),
      )
      .join("");
  }
  const count = Math.floor(line.length / spacing);
  // A slanted line ends up to twice the width from where it begins, and a dot half the spacing farther.
  const reach = 3 * width + spacing;
  const found: string[] = [];
  let next = 0;
  for (const part of line.parts) {
    const near = lengthsNear(part, within, reach);
    if (near !== undefined) {
      next = Math.max(next, Math.ceil((part.start + near.first) / spacing - 0.5));
      const last = Math.min(count - 1, Math.floor((part.start + near.last) / spacing - 0.5));
      for (; next <= last; next += 1) {
        found.push(repeated(line, edge, (next + 0.5) * spacing, width, spacing));
      }
    }
  }
  return found.join("");
}
