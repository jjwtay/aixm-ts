/** Shared public types of @aixm-ts/symbols. */

/**
 * Turns the coordinates of a mark into pixels of the image, by the six numbers that `transform` of a
 * canvas takes: `x` becomes `a * x + c * y + e`, and `y` becomes `b * x + d * y + f`.
 */
export type MarkTransform = readonly [
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
];

/**
 * Lines and areas of a symbol, as plain data. It is filled first, and then its lines are drawn, with
 * round ends and corners.
 */
export interface SymbolMark {
  readonly type: "path";
  readonly transform: MarkTransform;
  /** The data of an SVG path, which `Path2D` takes too. */
  readonly data: string;
  /** The color of the filling. Without it, it is not filled. */
  readonly fill?: string;
  /** What is inside, as SVG and `fill` of a canvas have it. Without it, it is `nonzero`. */
  readonly fillRule?: "evenodd";
  /** The color of the lines. Without it, it has none. */
  readonly stroke?: string;
  /** The width of the lines, before `transform`. */
  readonly strokeWidth?: number;
  /** The lengths of dashes and gaps, before `transform`. Without it, the lines are solid. */
  readonly dashes?: readonly number[];
}

/** An image for a place on a map. */
export interface MapSymbol {
  /** The image, a whole SVG document. */
  readonly svg: string;
  /**
   * The same image as plain data, the lowest first, for where SVG cannot be drawn, such as on a canvas
   * in a web worker.
   */
  readonly marks: readonly SymbolMark[];
  /** In pixels. */
  readonly width: number;
  /** In pixels. */
  readonly height: number;
  /** The pixel that lies on the place, from the left and from the top. */
  readonly anchor: readonly [x: number, y: number];
  /** The same for the same image, and only then, so that a map can keep one image for many places. */
  readonly key: string;
  /** What the symbol means, in English. It is the title of the image too. */
  readonly label: string;
}

/** A symbol of a chart, with what is written next to it. */
export interface ChartSymbol extends MapSymbol {
  /**
   * What to write next to it, such as `KAV`, or `150 m` over `(120 m)` for an obstacle, with a line
   * break between them. It is not in the image, and empty when nothing is known.
   */
  readonly text: string;
}

/**
 * The properties of a feature, as `toGeoJson` of `@aixm-ts/geojson` gives them: those of a time slice,
 * by their names in AIXM, and `@type` with the name of the feature. A property that has another form
 * than AIXM gives it counts as missing.
 */
export interface ChartFeature {
  /** The name of the AIXM feature, such as `Navaid`. */
  readonly "@type"?: string;
  /** The path to its geometry in the properties. The heights of an airspace and an obstacle are there. */
  readonly "@geometry"?: string;
  readonly [name: string]: unknown;
}

/** What a point is for the routes over it. {@link chartRoles} finds it out. */
export interface ChartRole {
  /** The code of AIXM. Filled symbols are for `COMPULSORY`. */
  readonly reporting?: "COMPULSORY" | "ON_REQUEST";
  /** Whether aircraft fly over it before they turn. It has a ring then. */
  readonly isFlyOver?: boolean;
  /** Whether it is a waypoint of area navigation: a star, and not a triangle. */
  readonly isWaypoint?: boolean;
  /** Whether it is equipment of a `Navaid`, whose symbol shows it already. It does not change the symbol. */
  readonly isEquipment?: boolean;
}

/** The colors of charts, each as SVG writes it. */
export interface ChartColors {
  /** Of navigation aids, points, obstacles, airspaces and routes. */
  readonly lines: string;
  /** Of aerodromes, and what is on them. */
  readonly aerodrome: string;
  /** Of airspace of class A. */
  readonly classA: string;
  /** Of the edge around symbols, which sets them off from the map. `none` leaves it out. */
  readonly halo: string;
}

/** How {@link chartSymbol} draws. */
export interface ChartSymbolOptions {
  /**
   * The height and the width of most symbols, in pixels. Localizers and holdings are three times as
   * large, by the same scale.
   *
   * @defaultValue 32
   */
  readonly size?: number;
  /** The colors that are not the usual ones. */
  readonly colors?: Partial<ChartColors>;
  /**
   * What the point is for the routes over it.
   *
   * @defaultValue A point that reports on request, and is no waypoint.
   */
  readonly role?: ChartRole;
}

/**
 * What an area has along the inside of its edge:
 *
 * | Edge       | What it is                 | Draw {@link edgePath} |
 * | ---------- | -------------------------- | --------------------- |
 * | `line`     | Nothing but the line       |                       |
 * | `ticks`    | Short lines across         | As lines              |
 * | `hatched`  | Slanted lines              | As lines              |
 * | `band`     | A pale band                | Filled                |
 * | `stippled` | Dots                       | Filled                |
 */
export type ChartEdge = "line" | "ticks" | "hatched" | "band" | "stippled";

/** How to draw an area or a line. It is plain data, for the style of any map. */
export interface ChartStyle {
  /** Of the line, of what is along it, and of the filling, as CSS writes it. */
  readonly color: string;
  /** Of the line, in pixels. */
  readonly width: number;
  /** The lengths of dashes and gaps in pixels, or none for a solid line. */
  readonly dashes: readonly number[];
  /** From 0 to 1. It is 0 for airspaces and lines. */
  readonly fillOpacity: number;
  readonly edge: ChartEdge;
  /** How far `edge` reaches into the area, in pixels. It is 0 for `line`. */
  readonly edgeWidth: number;
  /** From 0 to 1, for what is along the line. */
  readonly edgeOpacity: number;
  /** A short text for the map, with line breaks, such as `TMA DONLON C`, `FL 245` and `2500 ft MSL`. */
  readonly text: string;
  /** What it says, in English. */
  readonly label: string;
}

/** How {@link chartStyle} styles. */
export interface ChartStyleOptions {
  /** The colors that are not the usual ones. */
  readonly colors?: Partial<ChartColors>;
}

/** How {@link edgePath} draws. */
export interface EdgePathOptions {
  /**
   * How far it reaches into the area, in pixels: `edgeWidth` of a {@link ChartStyle}.
   *
   * @defaultValue 6
   */
  readonly width?: number;
  /**
   * From one tick, slanted line or dot to the next, in pixels.
   *
   * @defaultValue 24 for ticks, and 6 for the others
   */
  readonly spacing?: number;
  /**
   * Whether the ring is a hole in the area, so that the area is around it.
   *
   * @defaultValue false
   */
  readonly isHole?: boolean;
  /**
   * The part of the image that is needed, such as a tile, in the pixels of the positions. What is farther
   * outside of it than the edge is wide is left out, or nearly so. What is drawn is the same as without
   * it, so it meets that of the next tile. Give the whole ring all the same.
   *
   * @defaultValue Everything
   */
  readonly within?: readonly [minX: number, minY: number, maxX: number, maxY: number];
}

/** How {@link aixmIcon} draws. */
export interface AixmIconOptions {
  /**
   * The height in pixels.
   *
   * @defaultValue 32
   */
  readonly size?: number;
}
