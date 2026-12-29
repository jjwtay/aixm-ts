/** The symbols of radio navigation aids, 99 to 109, 121 and 178 of Annex 4 of ICAO. */
import { type Drawing, joined, MIDDLE, polar, polygon, ring } from "./drawing.js";

/** An aid as it is drawn, and when it is a compulsory reporting point. */
interface Navaid {
  readonly label: string;
  readonly drawing: Drawing;
  /** Without it, the charts have none, and it is drawn as the others. */
  readonly compulsory?: Drawing;
}

const DOT: Drawing = { filled: ring(1.3) };

const CORNERS = [0, 60, 120, 180, 240, 300].map((degrees) => polar(7.5, degrees));
const HEXAGON = polygon(CORNERS);
const BOX = "M7.5 9H24.5V23H7.5Z";

/** The corners of an arm of a TACAN, on the side of the hexagon from corner `first` to the next. */
function arm(first: number): readonly (readonly [number, number])[] {
  const [a = [0, 0], b = [0, 0]] = [CORNERS[first], CORNERS[(first + 1) % CORNERS.length]];
  const [x, y] = polar(4.5, first * 60 + 30);
  const moved = ([cornerX, cornerY]: readonly [number, number]) =>
    [cornerX + x - MIDDLE, cornerY + y - MIDDLE] as const;
  return [a, moved(a), moved(b), b];
}
const ARMS = [1, 3, 5].map(arm);
const THREE_ARMS = ARMS.map(polygon).join("");
/** The hexagon and its arms, without the lines between them. */
const TRIPOD = polygon(ARMS.flat());

const NDB_DOTS = [
  [5.5, 16],
  [7.8, 22],
  [10.1, 28],
  [12.4, 34],
]
  .flatMap(([radius = 0, count = 0]) =>
    Array.from({ length: count }, (_, index) => {
      const [x, y] = polar(radius, (index * 360) / count);
      return ring(0.6, Math.round(x * 100) / 100, Math.round(y * 100) / 100);
    }),
  )
  .join("");
const NDB: Drawing = joined(DOT, { filled: NDB_DOTS });
const COMPULSORY_NDB: Drawing = { filled: `${ring(4)}${NDB_DOTS}` };
const MARKER: Drawing = { lines: "M2.5 16Q16 6 29.5 16Q16 26 2.5 16Z" };

const VOR: Navaid = {
  label: "VOR",
  drawing: joined({ lines: HEXAGON }, DOT),
  compulsory: { lines: HEXAGON, filled: HEXAGON },
};
export const BASIC: Navaid = {
  label: "radio navigation aid",
  drawing: joined({ lines: ring(6) }, DOT),
};

/** By the codes of `type` of a `Navaid`. */
const NAVAIDS: ReadonlyMap<string | undefined, Navaid> = new Map<string, Navaid>([
  ["VOR", VOR],
  ["DME", { label: "DME", drawing: joined({ lines: BOX }, DOT) }],
  [
    "VOR_DME",
    {
      label: "VOR/DME",
      drawing: joined({ lines: `${HEXAGON}${BOX}` }, DOT),
      compulsory: { lines: `${HEXAGON}${BOX}`, filled: HEXAGON },
    },
  ],
  ["NDB", { label: "NDB", drawing: NDB, compulsory: COMPULSORY_NDB }],
  [
    "NDB_DME",
    {
      label: "NDB/DME",
      drawing: joined(NDB, { lines: BOX }),
      compulsory: joined(COMPULSORY_NDB, { lines: BOX }),
    },
  ],
  [
    "NDB_MKR",
    {
      label: "NDB and marker beacon",
      drawing: joined(NDB, MARKER),
      compulsory: joined(COMPULSORY_NDB, MARKER),
    },
  ],
  [
    "TACAN",
    {
      label: "TACAN",
      drawing: joined({ lines: TRIPOD }, DOT),
      compulsory: { lines: TRIPOD, filled: HEXAGON },
    },
  ],
  [
    "VORTAC",
    {
      label: "VORTAC",
      drawing: joined({ lines: HEXAGON, filled: THREE_ARMS }, DOT),
      compulsory: { lines: HEXAGON, filled: TRIPOD },
    },
  ],
  ["MKR", { label: "marker beacon", drawing: MARKER }],
]);

export const navaid = (type: string | undefined): Navaid => NAVAIDS.get(type) ?? BASIC;
