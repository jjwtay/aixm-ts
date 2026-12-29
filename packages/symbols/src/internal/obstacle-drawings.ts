/** The symbols of obstacles, 130 to 141 of Annex 4 of ICAO. */
import type { ChartFeature } from "../types.js";
import { type Drawing, joined, polar, ring, rounded } from "./drawing.js";
import { heightText, metresOf } from "./heights.js";
import { at, isYes, parentOf, textOf } from "./properties.js";

/** The foot of an obstacle, which lies on the place. */
const FOOT = [16, 25] as const;
/** What the charts call exceptionally high is "of the order of 300 m (1 000 ft)". */
const HIGH_METRES = 300;

/** An obstacle whose foot is `x` from the left. */
const mast = (x: number): Drawing => ({
  lines: `M${x - 4.5} 26.5 ${x} 11.5 ${x + 4.5} 26.5`,
  filled: ring(1.3, x, FOOT[1]),
});
const light = (x: number, degrees: readonly number[], y = 11): Drawing => ({
  thin: degrees
    .map((turn) => {
      const [[a, b], [c, d]] = [polar(3, turn), polar(6.5, turn)];
      const [left, top] = [x - 16, y - 16];
      return `M${rounded(a + left)} ${rounded(b + top)}L${rounded(c + left)} ${rounded(d + top)}`;
    })
    .join(""),
});

const ONE = mast(16);
const GROUP = joined(mast(12), mast(20));
const HIGH: Drawing = {
  lines: "M16 9V14M16 12C16 19 14.5 23 10.5 27M16 12C16 19 17.5 23 21.5 27",
  filled: `M16 12C16 19 14.5 23 10.5 27L13.6 27A2.6 2.6 0 0 1 16 21.6A2.6 2.6 0 0 1 18.4 27L21.5 27C17.5 23 16 19 16 12Z${ring(1.3, 16, FOOT[1])}`,
};

function turbine(x: number, scale = 1): Drawing {
  const hub = FOOT[1] - 13 * scale;
  const blades = [270, 30, 150].map((turn) => {
    const [[a, b], [c, d]] = [polar(1.8 * scale, turn), polar(8 * scale, turn)];
    const [left, top] = [x - 16, hub - 16];
    return `M${rounded(a + left)} ${rounded(b + top)}L${rounded(c + left)} ${rounded(d + top)}`;
  });
  return {
    thin: blades.join(""),
    lines: `M${x} ${rounded(hub + 3.5 * scale)}V${FOOT[1]}M${x - 2} ${FOOT[1]}H${x + 2}`,
  };
}
const TURBINE = turbine(16);
const TURBINES = joined(turbine(10.5, 0.8), turbine(21.5, 0.8));

interface Obstacle {
  readonly label: string;
  readonly text: string;
  readonly drawing: Drawing;
  readonly anchor: readonly [number, number];
}

function shape(type: string | undefined, isGroup: boolean, isHigh: boolean) {
  if (type === "WINDMILL_FARMS" || (type === "WINDMILL" && isGroup)) {
    const rays = joined(light(10.5, [330, 210], 14.6), light(21.5, [330, 210], 14.6));
    return ["group of wind turbines", TURBINES, rays] as const;
  }
  if (type === "WINDMILL") {
    return ["wind turbine", TURBINE, light(16, [330, 210, 300, 240], 12)] as const;
  }
  if (isGroup) {
    const rays = joined(light(12, [180, 220, 260]), light(20, [280, 320, 0]));
    return ["group of obstacles", GROUP, rays] as const;
  }
  return isHigh
    ? (["exceptionally high obstacle", HIGH, light(16, [180, 0, 225, 270, 315], 8.5)] as const)
    : (["obstacle", ONE, light(16, [180, 225, 270, 315, 0])] as const);
}

/** The obstacle of a `VerticalStructure`, by the part that has the geometry. */
export function obstacle(feature: ChartFeature): Obstacle {
  const path = feature["@geometry"] ?? "";
  const part = at(feature, parentOf(path));
  const elevation = heightText(at(feature, path), "elevation");
  const height = heightText(part, "verticalExtent");
  const isLighted = isYes(feature, "lighted");
  const isHigh = (metresOf(part, "verticalExtent") ?? 0) >= HIGH_METRES;
  const [name, drawing, rays] = shape(textOf(feature, "type"), isYes(feature, "group"), isHigh);
  return {
    label: isLighted ? `lighted ${name}` : name,
    text: [elevation, height && `(${height})`].filter(Boolean).join("\n"),
    drawing: isLighted ? joined(drawing, rays) : drawing,
    anchor: FOOT,
  };
}
