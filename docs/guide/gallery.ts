/** What the page about the symbols shows, drawn by `@aixm-ts/symbols` itself. */
import {
  aixmIcon,
  type ChartFeature,
  type ChartRole,
  type ChartStyle,
  chartStyle,
  chartSymbol,
  edgePath,
  type MapSymbol,
} from "@aixm-ts/symbols";

import { ICON_NAMES } from "../../scripts/generate/icon-names.ts";

/** An image, and what makes it. */
export interface Item {
  readonly svg: string;
  readonly code: string;
  readonly label: string;
}

function itemOf(code: string, symbol: MapSymbol | undefined): Item {
  if (symbol === undefined) {
    throw new Error(`${code} has no symbol`);
  }
  return { code, svg: symbol.svg, label: symbol.label };
}

const SIZE = 48;

/** The symbols of one type of feature, by what is written below each. */
function itemsOf(
  type: string,
  features: Readonly<Record<string, ChartFeature>>,
  size: number = SIZE,
): readonly Item[] {
  return Object.entries(features).map(([code, feature]) =>
    itemOf(code, chartSymbol({ "@type": type, ...feature }, { size })),
  );
}

export const navaids: readonly Item[] = [
  "VOR",
  "DME",
  "VOR_DME",
  "NDB",
  "NDB_DME",
  "NDB_MKR",
  "TACAN",
  "VORTAC",
  "MKR",
  "DF",
].map((type) => itemOf(type, chartSymbol({ "@type": "Navaid", type }, { size: SIZE })));

const ROLES: Readonly<Record<string, ChartRole>> = {
  "on request": {},
  compulsory: { reporting: "COMPULSORY" },
  "fly-over": { isFlyOver: true },
  "compulsory, fly-over": { reporting: "COMPULSORY", isFlyOver: true },
};

function withRoles(feature: ChartFeature, common: ChartRole = {}): readonly Item[] {
  return Object.entries(ROLES).map(([code, role]) =>
    itemOf(code, chartSymbol(feature, { role: { ...common, ...role }, size: SIZE })),
  );
}

export const points: readonly Item[] = withRoles({ "@type": "DesignatedPoint" });
export const waypoints: readonly Item[] = withRoles(
  { "@type": "DesignatedPoint" },
  { isWaypoint: true },
);
export const navaidRoles: readonly Item[] = withRoles({ "@type": "Navaid", type: "VOR" });

export const airports: readonly Item[] = itemsOf("AirportHeliport", {
  CIVIL: { controlType: "CIVIL" },
  MIL: { controlType: "MIL" },
  JOINT: { controlType: "JOINT" },
  "CIVIL, on water": { controlType: "CIVIL", type: "SPB" },
  "MIL, on water": { controlType: "MIL", type: "SPB" },
  "JOINT, on water": { controlType: "JOINT", type: "SPB" },
  Heliport: { type: "HP" },
  "Landing site": { type: "LS" },
  Abandoned: { abandoned: "YES" },
  "No controlType": {},
});

const HIGH: ChartFeature = {
  "@geometry": "part[0].horizontalProjection_location",
  part: [{ verticalExtent: { uom: "M", value: 400 } }],
};

export const obstacles: readonly Item[] = itemsOf("VerticalStructure", {
  Obstacle: {},
  "Obstacle, lighted": { lighted: "YES" },
  Group: { group: "YES" },
  "Group, lighted": { group: "YES", lighted: "YES" },
  "From 300 m": HIGH,
  "From 300 m, lighted": { ...HIGH, lighted: "YES" },
  WINDMILL: { type: "WINDMILL" },
  "WINDMILL, lighted": { type: "WINDMILL", lighted: "YES" },
  WINDMILL_FARMS: { type: "WINDMILL_FARMS" },
  "WINDMILL_FARMS, lighted": { type: "WINDMILL_FARMS", lighted: "YES" },
});

export const ground: readonly Item[] = [
  "AeronauticalGroundLight",
  "AirportHotSpot",
  "TouchDownLiftOff",
  "RunwayVisualRange",
  "CheckpointVOR",
  "ApproachLightingSystem",
].map((type) => itemOf(type, chartSymbol({ "@type": type }, { size: SIZE })));

export const turned: readonly Item[] = [
  ...itemsOf("HoldingPattern", {
    "Holding, 090°, RIGHT": { inboundCourse: 90, turnDirection: "RIGHT" },
    "Holding, 030°, LEFT": { inboundCourse: 30, turnDirection: "LEFT" },
  }),
  ...itemsOf("Localizer", { "Localizer, 084°": { trueBearing: 84 } }),
];

export const icons: readonly Item[] = Object.values(ICON_NAMES).map((name) =>
  itemOf(name, aixmIcon(name, { size: SIZE })),
);

/** An area as a map can draw it. */
export interface Area {
  readonly code: string;
  readonly path: string;
  /** What is along the edge, and whether it is filled or has lines. */
  readonly edge: string;
  readonly isEdgeFilled: boolean;
  readonly style: ChartStyle;
}

const CORNERS = [
  [16, 24],
  [96, 12],
  [184, 40],
  [168, 104],
  [48, 108],
  [16, 24],
] as const;
const PATH = `M${CORNERS.map((corner) => corner.join(" ")).join("L")}Z`;

function areaOf(code: string, feature: ChartFeature): Area {
  const style = chartStyle(feature);
  if (style === undefined) {
    throw new Error(`${code} has no style`);
  }
  return {
    code,
    path: PATH,
    edge: edgePath(CORNERS, style.edge, { width: style.edgeWidth }),
    isEdgeFilled: style.edge === "band" || style.edge === "stippled",
    style,
  };
}

const classes = (classification: string): ChartFeature => ({ class: [{ classification }] });

const AIRSPACES: Readonly<Record<string, ChartFeature>> = {
  FIR: { type: "FIR", name: "AMSWELL" },
  "TMA, class A": { type: "TMA", name: "DONLON", ...classes("A") },
  "TMA, class C": { type: "TMA", name: "DONLON", ...classes("C") },
  "CTA, class F": { type: "CTA", name: "DONLON", ...classes("F") },
  "CTA, class G": { type: "CTA", name: "DONLON", ...classes("G") },
  CTR: { type: "CTR", name: "DONLON" },
  ADV: { type: "ADV", name: "DONLON" },
  ATZ: { type: "ATZ", name: "DONLON" },
  P: { type: "P", designator: "EAP1" },
  R: { type: "R", designator: "EAR3" },
  D: { type: "D", designator: "EAD4" },
  ADIZ: { type: "ADIZ", name: "DONLON" },
};

export const areas: readonly Area[] = Object.entries(AIRSPACES).map(([code, feature]) =>
  areaOf(code, { "@type": "Airspace", ...feature }),
);
