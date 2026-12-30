# @aixm-ts/symbols

Draws AIXM features with the symbols of aeronautical charts, as SVG text and as plain data for a
canvas, for any map or page. The styles of areas are plain data. It has no dependencies.

**Documentation:** [all symbols](https://jjwtay.github.io/aixm-ts/guide/symbols), [getting started](https://jjwtay.github.io/aixm-ts/guide/getting-started) and the
[API reference](https://jjwtay.github.io/aixm-ts/api/symbols).

| Function      | What it gives                                                           |
| ------------- | ----------------------------------------------------------------------- |
| `chartSymbol` | The symbol of a point, such as a navaid, an airport or an obstacle      |
| `chartStyle`  | The style of an area or a line, such as an airspace or a route          |
| `edgePath`    | What a chart has along the edge of an area, as the data of an SVG path  |
| `chartRoles`  | Which points are compulsory reporting points, waypoints, or to fly over |
| `aixmIcon`    | The icon of the AIXM team for a type of feature, for legends and lists  |

```sh
npm install @aixm-ts/symbols
```

```ts
import { chartSymbol } from "@aixm-ts/symbols";

const symbol = chartSymbol({ "@type": "Navaid", type: "VOR_DME", designator: "KAV" });
symbol?.label; // "VOR/DME"
symbol?.text; // "KAV", to write next to it
symbol?.svg; // "<svg xmlns=..."
symbol?.anchor; // [16, 16], the pixel that lies on the place
symbol?.key; // the same for the same image, for a cache
```

The properties of the features of [`@aixm-ts/geojson`](../geojson) can be given as they are. Use its
option `date`, so that there is one state of each feature.

**Not for navigation.** The convention is Appendix 2 of Annex 4 of ICAO, with drawings of our own. This
package is not from ICAO, EUROCONTROL or the FAA, and not approved by them.

## A map

```ts
import { chartRoles, chartStyle, chartSymbol } from "@aixm-ts/symbols";

const roles = chartRoles(geojson.features.map(({ properties }) => properties));
for (const { geometry, properties } of geojson.features) {
  const key = properties["@identifier"]?.toLowerCase() ?? `#${properties["@id"]}`;
  const role = roles.get(key) ?? {};
  if (geometry?.type !== "Point") {
    console.log(chartStyle(properties)?.label);
  } else if (!role.isEquipment) {
    console.log(chartSymbol(properties, { role })?.svg);
  }
}
```

- **`role`** says what a point is for the routes over it. In AIXM the segments of routes say that, and not
  the point. So give `chartRoles` all features, and not only those in view.
- **The key** is the `@identifier` in lower case. Features without one, as in the files of the FAA, have `#` and
  their `@id`, which is of one file only: give `chartRoles` the features of one file at a time then.
- **`isEquipment`** is for the `VOR` and the `DME` of a `Navaid`, which has the symbol for both. Leave them
  out, or they are drawn over it.

## Points

| Feature                                                                                                       | Symbol                                                                                                           |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Navaid`, by its `type`                                                                                       | VOR, DME, VOR/DME, NDB, NDB/DME, NDB and marker, TACAN, VORTAC, marker beacon. Any other has the general symbol. |
| `VOR`, `DME`, `NDB`, `TACAN`, `MarkerBeacon`                                                                  | The same                                                                                                         |
| `DesignatedPoint`                                                                                             | A triangle, or a star with `isWaypoint`                                                                          |
| `AirportHeliport`                                                                                             | Civil, military, joint, on water, heliport, landing site, or closed                                              |
| `VerticalStructure`                                                                                           | An obstacle, a group, a wind turbine, or an exceptionally high one, from 300 m. With rays when it is lighted.    |
| `HoldingPattern`                                                                                              | Turned by its `inboundCourse`, on the side of its `turnDirection`                                                |
| `Localizer`                                                                                                   | Its beam, by its `trueBearing`                                                                                   |
| `AeronauticalGroundLight`, `AirportHotSpot`, `TouchDownLiftOff`, `RunwayVisualRange`, `CheckpointVOR`, lights | Each its own                                                                                                     |

- **A compulsory reporting point is filled,** and one to fly over has a ring. The charts have no filled DME
  and marker beacon, so only `label` tells it there.
- **An airport without a `controlType`** has the symbol for charts that do not tell civil from military.
- **An airport is closed** when it is `abandoned`, or `CLOSED` for everybody and all the time. A closure with
  a `timeInterval` or a `usage` is not evaluated.
- **The foot of an obstacle** lies on the place. `anchor` has that. `text` has its elevation, and its height in
  parentheses.
- **Not to scale:** a holding or a beam always has the same size. A magnetic course is drawn as a true one.
  `trueBearing` of a localizer is taken as the course to the runway, which AIXM does not define.
- **`undefined`** is the result when the charts have no symbol. [`aixmIcon`](#icons) may have an icon.

`size` is in pixels, 32 if not given. `colors` replaces single colors, such as `{ lines: "#a0217a" }` for
magenta, which the charts have too.

## Areas and lines

```ts
import { chartStyle } from "@aixm-ts/symbols";

chartStyle({ "@type": "Airspace", type: "D", designator: "EAD4" });
// {
//   color: "#28337f",
//   width: 1.5,
//   dashes: [],
//   fillOpacity: 0,
//   edge: "hatched",
//   edgeWidth: 8,
//   edgeOpacity: 1,
//   text: "EAD4",
//   label: "Danger area EAD4",
// }
```

| Airspace                                                | Line             | `edge`                  |
| ------------------------------------------------------- | ---------------- | ----------------------- |
| `FIR`, `UIR`                                            | Heavy            | `ticks`                 |
| `CTA`, `UTA`, `OCA`, `TMA`, `AWY`                       | Solid            | By the class, see below |
| `CTR`                                                   | Broken           | `line`                  |
| `ADV`, `UADV`                                           | Heavy and broken | `line`                  |
| `ATZ`                                                   | Dotted           | `line`                  |
| `P`, `R`, `D`, and `TSA`, `TRA`, `CBA`, `A`, `W`, `MOA` | Solid            | `hatched`               |
| `ADIZ`                                                  | Solid            | `stippled`              |
| Any other                                               | Solid            | `line`                  |

- **The class** gives a `band` for A to E, a heavy line for F, and `ticks` for G. A has a color of its own. An
  airspace with several classes has a solid line, and all of them in its text.
- **Annex 4 only names prohibited, restricted and danger areas** for the slanted lines. That the other reserved
  areas have them too is our choice.
- **`text` is for the map,** with the limits of the volume that the geometry is of.
- **Route segments** have a solid line, and the title of the link to their route. Runways are filled, taxiways
  and aprons pale.

Most maps cannot draw what is along the edge. `edgePath` makes it from the positions in pixels, for SVG or a
canvas. Without it, the line alone still shows the right area:

```ts
import { chartStyle, edgePath } from "@aixm-ts/symbols";

const style = chartStyle(properties);
if (style !== undefined) {
  const path = new Path2D(edgePath(ring, style.edge, { width: style.edgeWidth }));
  context.globalAlpha = style.edgeOpacity;
  if (style.edge === "band" || style.edge === "stippled") {
    context.fillStyle = style.color;
    context.fill(path);
  } else {
    context.strokeStyle = style.color;
    context.stroke(path);
  }
}
```

It begins where the ring begins. So give it the whole ring, and not a part cut to a tile, or the ticks of two
tiles do not meet.

At a large scale, most of a long edge is outside of the image. `within` leaves that out, which takes much less
time, and what is drawn still meets that of the next tile:

```ts
// The ring in the pixels of a tile with 256 of them on each side.
edgePath(ring, style.edge, { width: style.edgeWidth, within: [0, 0, 256, 256] });
```

## On a canvas

A web worker cannot draw SVG. `marks` has the same image as plain data, for a canvas:

```ts
import type { MapSymbol } from "@aixm-ts/symbols";

/** Draws `symbol` with its anchor at `x` and `y`. */
function draw(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  { marks, anchor }: MapSymbol,
  x: number,
  y: number,
): void {
  for (const mark of marks) {
    const path = new Path2D(mark.data);
    context.save();
    context.translate(x - anchor[0], y - anchor[1]);
    context.transform(...mark.transform);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.setLineDash(mark.dashes ?? []);
    if (mark.fill !== undefined) {
      context.fillStyle = mark.fill;
      context.fill(path, mark.fillRule ?? "nonzero");
    }
    if (mark.stroke !== undefined) {
      context.lineWidth = mark.strokeWidth ?? 1;
      context.strokeStyle = mark.stroke;
      context.stroke(path);
    }
    context.restore();
  }
}
```

- **The order counts:** the first mark is at the bottom.
- **For a screen with more pixels,** scale the context before.
- **The marks have the form of those of `@avwx-ts/symbols`,** so one function can draw both. Only icons have a
  `fillRule`, which that package does not know.

## Icons

```ts
import { aixmIcon } from "@aixm-ts/symbols";

aixmIcon("AirTrafficControlService")?.svg;
```

The AIXM team has [an icon for each type of feature](https://github.com/aixm/symbols). They say what type it is,
and nothing else, so they are for legends, lists and trees. They have a white square behind them.

- **61 features have one.** There is none for `VerticalStructure`, for example.
- **Twelve icons are left out:** two hold a bitmap, one is for an object that is no feature, and for nine the name
  of the file does not tell which feature is meant.
- **Their corners are rounded** a little more than in the original files.
- **Their licence** is the BSD 3-Clause License, in `THIRD-PARTY-NOTICES.md`.

## What is not drawn

- **Instrument procedures:** legs, final approach fixes and minimum altitudes.
- **Change-over points, and the compass rose** around a VOR.
- **What has a direction that AIXM does not give at the point,** such as holding positions of taxiways. Marker
  beacons are not turned.
- **Power lines** are plain lines.
