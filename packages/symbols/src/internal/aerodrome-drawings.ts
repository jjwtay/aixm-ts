/** The symbols of aerodromes, 84 to 94 of Annex 4 of ICAO. */
import { type Drawing, joined, polar, ring, rounded } from "./drawing.js";
import { isYes, listOf, property, textOf } from "./properties.js";

const EDGE = 8.5;

/** Lines from the edge of a circle outwards. */
const ticks = (count: number, from: number, to: number): string =>
  Array.from({ length: count }, (_, index) => {
    const [[a, b], [c, d]] = [from, to].map((radius) => polar(radius, (index * 360) / count)) as [
      readonly [number, number],
      readonly [number, number],
    ];
    return `M${rounded(a)} ${rounded(b)}L${rounded(c)} ${rounded(d)}`;
  }).join("");

const FIELD: Drawing = { lines: ring(EDGE) };
const CIVIL: Drawing = joined(FIELD, { lines: ticks(4, EDGE, 13) });
const INNER: Drawing = { thin: ring(5.8) };
const ANCHOR: Drawing = {
  thin: `${ring(1, 16, 12.2)}M16 13.2V20M14 14.7H18M12.4 17.4Q13 20 16 20Q19 20 19.6 17.4`,
};
/** Also for where helicopters land on an aerodrome. */
export const LETTER_H: Drawing = { lines: "M13 12V20M19 12V20M13 16H19" };
export const HELIPORT: Drawing = joined(FIELD, LETTER_H);
const CLOSED: Drawing = joined(FIELD, { lines: "M12.5 11.5 19.5 20.5M19.5 11.5 12.5 20.5" });
const NOT_CLASSIFIED: Drawing = { lines: `${ring(4.8)}${ticks(8, 4.8, 7.8)}` };

const KINDS: ReadonlyMap<string | undefined, readonly [label: string, Drawing]> = new Map([
  ["CIVIL", ["civil", CIVIL]],
  ["MIL", ["military", joined(FIELD, INNER)]],
  ["JOINT", ["joint civil and military", joined(CIVIL, INNER)]],
]);

/** Closed for everybody and all the time, as far as it is known. */
function isClosed(airport: unknown): boolean {
  const availability = listOf(airport, "availability");
  return (
    availability.length > 0 &&
    availability.every(
      (one) =>
        textOf(one, "operationalStatus") === "CLOSED" &&
        ["timeInterval", "usage"].every((name) => {
          const only = property(one, name);
          return only === undefined || only === null || listOf(one, name).length === 0;
        }),
    )
  );
}

export function aerodrome(airport: unknown): readonly [label: string, Drawing] {
  if (isYes(airport, "abandoned") || isClosed(airport)) {
    return ["abandoned or closed aerodrome", CLOSED];
  }
  const type = textOf(airport, "type");
  if (type === "HP") {
    return ["heliport", HELIPORT];
  }
  if (type === "LS") {
    return ["landing site", FIELD];
  }
  const kind = KINDS.get(textOf(airport, "controlType"));
  if (kind === undefined || ![undefined, "AD", "AH", "SPB"].includes(type)) {
    return ["aerodrome", NOT_CLASSIFIED];
  }
  const [name, drawing] = kind;
  return type === "SPB"
    ? [`${name} water aerodrome`, joined(drawing, ANCHOR)]
    : [`${name} aerodrome`, drawing];
}
