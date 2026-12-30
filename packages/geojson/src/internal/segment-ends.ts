/** Finds where the segments of routes begin and end in a message, for the option `segmentLines`. */
import { type FeatureIndex, indexFeatures, stateAt } from "@aixm-ts/parser/features";
import { CoordinatesError } from "@gml-ts/parser";
import type { Geometry, LineString, Position } from "geojson";

import type { AixmFeature, AixmMessage, ToGeoJsonReport } from "../types.js";
import { lineBetween, linkAt, pointAt } from "./segment-line.js";
import { geometryIn, isShape, type Shape } from "./shape.js";
import { everySlice, type Slice } from "./slices.js";

/** The property with the position of each feature that a segment can begin or end at. */
const POSITION_IN: ReadonlyMap<string, string> = new Map([
  ["DesignatedPoint", "location"],
  ["Navaid", "location"],
  ["RunwayCentrelinePoint", "location"],
  ["TouchDownLiftOff", "aimingPoint"],
  ["AirportHeliport", "ARP"],
]);

export interface SegmentEndsOptions {
  readonly date: Date | undefined;
  /** Converts a geometry of a feature. It throws a `CoordinatesError` when it cannot. */
  readonly convert: (geometry: Shape, feature: AixmFeature) => Geometry | null;
  readonly report: (report: ToGeoJsonReport) => void;
}

/** Makes the lines of the segments in one message. */
export class SegmentEnds {
  readonly #message: AixmMessage;
  readonly #options: SegmentEndsOptions;
  /** The positions by the links to them, since most points have several segments. */
  readonly #known = new Map<string, Position | undefined>();
  #index: FeatureIndex<AixmFeature> | undefined;

  constructor(message: AixmMessage, options: SegmentEndsOptions) {
    this.#message = message;
    this.#options = options;
  }

  /** The features that a link is to: all members with time slices of one. */
  #find(link: string): readonly AixmFeature[] {
    this.#index ??= indexFeatures(this.#message);
    const found = this.#index.find(link);
    const [first] = found;
    // A link to a gml:id finds one member, and another has another gml:id.
    const same = this.#index.find(first?.identifier?.value);
    const all = first !== undefined && same.includes(first) ? same : found;
    return all.filter(({ kind }) => kind === first?.kind);
  }

  /** The time slice, or the state at the date, that says where a feature is. */
  #placeOf(features: readonly AixmFeature[], name: string): Shape | undefined {
    const { date } = this.#options;
    if (date !== undefined) {
      return { ...stateAt(features, date).state };
    }
    return features
      .flatMap((feature) => everySlice({ feature, path: "" }))
      .map(({ shape }) => shape)
      .findLast((shape) => shape.interpretation !== "TEMPDELTA" && isShape(shape[name]));
  }

  #convert(property: unknown, feature: AixmFeature): Position | undefined {
    const geometry = isShape(property) ? geometryIn(property) : undefined;
    const converted = geometry && this.#options.convert(geometry, feature);
    return converted?.type === "Point" ? converted.coordinates : undefined;
  }

  #linked(link: string): Position | undefined {
    if (!this.#known.has(link)) {
      const features = this.#find(link);
      const [feature] = features;
      const name = POSITION_IN.get(feature?.kind ?? "");
      const position =
        feature === undefined || name === undefined
          ? undefined
          : this.#convert(this.#placeOf(features, name)?.[name], feature);
      this.#known.set(link, position);
    }
    return this.#known.get(link);
  }

  /** The position of an end. What is wrong with it is said where the position is, and not here. */
  #positionOf(end: unknown, feature: AixmFeature): Position | undefined {
    const link = linkAt(end);
    try {
      return link === undefined ? this.#convert(pointAt(end), feature) : this.#linked(link);
    } catch (error) {
      if (error instanceof CoordinatesError || error instanceof RangeError) {
        return undefined;
      }
      throw error;
    }
  }

  /** The line of a time slice of a segment that has none. Reports the ends that are not known. */
  lineOf({ shape, placeOf }: Slice): LineString | undefined {
    // A change of something else has no ends, and no line in the file either.
    if (isShape(shape.curveExtent) || !(isShape(shape.start) || isShape(shape.end))) {
      return undefined;
    }
    const [start, end] = ["start", "end"].map((name) => {
      const { feature, path } = placeOf(name);
      const position = this.#positionOf(shape[name], feature);
      if (position === undefined) {
        const link = linkAt(shape[name]);
        const why =
          link === undefined
            ? `the ${name} is not known`
            : `"${link}" has no position in the message`;
        const message = `there is no line, since ${why}`;
        this.#options.report({ path: `${path}.${name}`, feature, message });
      }
      return position;
    });
    return start === undefined || end === undefined ? undefined : lineBetween(start, end);
  }
}
