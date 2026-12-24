import { describe, expectTypeOf, it } from "vitest";

import type {
  AIXMBasicMessage,
  AirportHeliport,
  CurvePropertyType,
  ElevatedPoint,
  Event,
  EventElement,
} from "../src/index.js";

type Feature = NonNullable<AIXMBasicMessage["hasMember"][number]["AbstractAIXMFeature"]>;

describe("@aixm-ts/aixm511", () => {
  it("types elements by their kind", () => {
    expectTypeOf<AirportHeliport["kind"]>().toEqualTypeOf<"AirportHeliport">();
    expectTypeOf<ElevatedPoint["kind"]>().toEqualTypeOf<"ElevatedPoint">();
  });

  it("has the features of AIXM and of its Event extension in a message", () => {
    expectTypeOf<AirportHeliport>().toExtend<Feature>();
    expectTypeOf<Event>().toExtend<Feature>();
  });

  it("tells the two versions of Event apart", () => {
    expectTypeOf<Event["kind"]>().toEqualTypeOf<"Event">();
    expectTypeOf<EventElement["kind"]>().toEqualTypeOf<"event51:Event">();
    expectTypeOf<EventElement>().toExtend<Feature>();
  });

  it("tells the curves of AIXM and GML apart", () => {
    type Kind = NonNullable<CurvePropertyType["AbstractCurve"]>["kind"];
    expectTypeOf<"Curve" | "aixm:Curve">().toExtend<Kind>();
  });
});
