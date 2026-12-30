# @aixm-ts/geojson

Converts messages of [`@aixm-ts/parser`](../parser), a peer dependency, to GeoJSON, with
[`@gml-ts/geojson`](https://github.com/jjwtay/gml-ts) for the geometries. AIXM 5.2, 5.1.1 and 5.1.

**Documentation:** [getting started](https://jjwtay.github.io/aixm-ts/guide/getting-started) and the
[API reference](https://jjwtay.github.io/aixm-ts/api/geojson).

```sh
npm install @aixm-ts/geojson @aixm-ts/parser @xmlez/adapter-fast-xml-parser
```

```ts
import { toGeoJson } from "@aixm-ts/geojson";
import { parseAixm } from "@aixm-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const { message } = parseAixm(xml, fastXmlParserAdapter);
const geojson = toGeoJson(message, {
  errors: "report",
  onReport: ({ path, message }) => console.warn(path, message),
});
```

## Features

**Each geometry of a time slice is a GeoJSON feature.** An airport with a reference point
and a boundary gives two, and an airspace gives one for each volume. A time slice without
a geometry gives a feature whose `geometry` is `null`.

```ts
geojson.features[0].properties;
// {
//   "@type": "AirportHeliport",
//   "@id": "uuid.dd062d88-3e64-4a5d-bebd-89476db9ebea",
//   "@identifier": "dd062d88-3e64-4a5d-bebd-89476db9ebea",
//   "@geometry": "ARP",
//   interpretation: "BASELINE",
//   designator: "EADH",
//   ARP: { elevation: { uom: "M", value: "18" }, verticalDatum: "EGM_96", ... },
//   ...
// }
```

- **`@geometry`** is the path to the geometry in the properties. For an airspace it is
  `geometryComponent[0].theAirspaceVolume.horizontalProjection`, and the limits of that
  volume are next to it, in `geometryComponent[0].theAirspaceVolume`. What the geometry
  has beside its positions, such as `elevation`, is at the path itself.
- **Values** are as the parser gives them. One with a `uom` is an object with `uom` and
  `value`, and one with `xsi:nil` is `null`.
- **Time slices are not merged** without the option `date`. A digital NOTAM can have the
  `BASELINE` and the `TEMPDELTA` of one feature: compare `interpretation` and `validTime`.
- **`@id`** is the `gml:id` of the AIXM feature, and `@identifier` its UUID, which
  [the files of the FAA](../parser#the-files-of-the-faa) do not have. Another file can have the same `@id`
  for something else. The GeoJSON feature itself has no `id`, since several can come from one AIXM feature.

## The state at a date

With the option `date` there is one state of each AIXM feature in the place of its time
slices: the baseline, with the temporary changes in it. A digital NOTAM often comes without
the baseline, so put the members of both messages together:

```ts
const message = {
  ...airports.message,
  hasMember: [...airports.message.hasMember, ...notam.message.hasMember],
};
const now = toGeoJson(message, { date: new Date() });

now.features[0].properties["@changes"]; // ["availability"]
```

- **`@changes`** has the names of the properties that are temporary. There is none when
  nothing is.
- **A feature without a baseline then** is left out, and `onReport` is called. It is also
  called for a permanent change that the baseline does not have yet.

Both messages have to be of the same version of the types. A link to a geometry, such as
`#p1`, is followed in its own feature first, since two files can have the same `gml:id`. The rules are those of
[`stateAt`](../parser#the-state-at-a-moment) of `@aixm-ts/parser`.

**With `parseAixmStream`, put the `hasMember` of all pieces together first.** The baseline of a feature and a
temporary change to it can be in different pieces. Converted piece by piece, the old state would then look like
the current one, without a report.

## Geometries

- **Arcs and circles** become lines, `arcSegments` for a whole circle. Those given by
  their centre and radius are computed on the ellipsoid of WGS 84. They need a system
  with longitudes and latitudes.
- **Links** to geometries of the message, such as `xlink:href="#p1"`, are followed.
- **Geodesic lines** get no positions in between, so a long one is off its path on a map.
- **The elevation** is in the properties only, and not a third coordinate.
- **Reference systems:** the order of the coordinates goes by the `srsName`. A geometry
  without one is an error until you give the option `srsName`, and a system far from
  WGS 84 needs `reproject`.

## Segments of routes without a line

Some files, such as [those of the FAA](../parser#the-files-of-the-faa), have no `curveExtent` for the segments
of routes, but only links to the points where they start and end. Their GeoJSON has no geometry then. The
option `segmentLines` makes a line between the two:

```ts
const geojson = toGeoJson(message, { segmentLines: true });

geojson.features[0].properties["@madeFrom"]; // ["start", "end"]
```

- **The line is not in the file,** so `@madeFrom` in the properties tells it, and there is no `@geometry`. It is
  straight in degrees, so a long one is off its path on a map. Over the 180th meridian its longitude goes
  beyond 180 degrees.
- **An end without a position** gives no line, and is reported. In the airways of the FAA that is about one
  segment in five.
- **Which position:** with `date`, the one at that date. Without it, the last one that is not temporary.

With `parseAixmStream` a segment and its ends can be in different pieces. `segmentLine` makes the line from
positions that you kept:

```ts
import { segmentLine, toGeoJson } from "@aixm-ts/geojson";
import { gmlIdOf, parseAixmStream } from "@aixm-ts/parser";

const positions = new Map<string | undefined, readonly number[]>();
const segments = [];
for await (const { message } of parseAixmStream(stream, saxAdapter)) {
  for (const feature of toGeoJson(message).features) {
    if (feature.geometry?.type === "Point") {
      positions.set(feature.properties["@id"], feature.geometry.coordinates);
    } else if (feature.properties["@type"] === "RouteSegment") {
      segments.push(feature);
    }
  }
}
for (const segment of segments) {
  segment.geometry ??=
    segmentLine(segment.properties, (link) => positions.get(gmlIdOf(link))) ?? null;
}
```

This is for links to a `gml:id`. For those to a UUID, keep the positions by `@identifier`.

## What is not converted

A geometry that cannot be converted throws a `CoordinatesError`. With `errors: "report"`
it is reported and its feature has no geometry, and `errors: "ignore"` does the same without
reports. In particular:

- **Links to other features,** such as a `curveMember` with the `urn:uuid:` of a
  `GeoBorder`. AIXM means the part of the border between two points, which is not
  computed.

These have no geometry, without an error:

- **An airspace made of others:** its `contributorAirspace` is in the properties, and the
  geometry of the other airspace is not copied.
- **The `operation` of a volume,** such as `SUBTR`, is in the properties, and not applied.
  Every volume with a geometry is a feature.

`onReport` is also called for whatever else the result does not have, such as
`featureMetadata`, or the `annotation` of a curve in a surface. A `boundedBy` is left out
without a report.
