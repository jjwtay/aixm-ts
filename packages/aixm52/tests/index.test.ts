import { describe, expectTypeOf, it } from "vitest";

import type {
  AIXMBasicMessage,
  AirportHeliport,
  CurvePropertyType,
  ElevatedPoint,
} from "../src/index.js";

type Feature = NonNullable<AIXMBasicMessage["hasMember"][number]["AbstractAIXMFeature"]>;

describe("@aixm-ts/aixm52", () => {
  it("types elements by their kind", () => {
    expectTypeOf<AirportHeliport["kind"]>().toEqualTypeOf<"AirportHeliport">();
    expectTypeOf<ElevatedPoint["kind"]>().toEqualTypeOf<"ElevatedPoint">();
  });

  it("has the features of AIXM in a message", () => {
    expectTypeOf<AirportHeliport>().toExtend<Feature>();
  });

  it("tells the curves of AIXM and GML apart", () => {
    type Kind = NonNullable<CurvePropertyType["AbstractCurve"]>["kind"];
    expectTypeOf<"Curve" | "aixm:Curve">().toExtend<Kind>();
  });
});
