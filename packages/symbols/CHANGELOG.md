# @aixm-ts/symbols

## 0.8.1

No changes in this release.

## 0.8.0

### Minor Changes

- c0ad823: Read the AIXM files of the FAA, those of `aixm5.1.zip` of its NASR subscription. `parseAixm` and `parseAixmStream` read their `<faa:SubscriberFile>` as an ordinary message, and `detectAixmVersion` gives `"5.1"` for it.

  Links that are written as a path to a `gml:id`, as in these files, are followed like `#` and the `gml:id`: by `indexFeatures`, `toGeoJson` and `chartRoles`. The new `gmlIdOf` of `@aixm-ts/parser` gives the `gml:id` of such a link.

  - **`toGeoJson` gives one more property,** `@id`, with the `gml:id` of the feature.
  - **`chartRoles` follows links to a `gml:id` too.** Until now it only followed those to a UUID. The key of a feature without an `@identifier` is `#` and its `@id`.

## 0.7.0

### Minor Changes

- d00ee7f: `parseAixmStream` reads a message in pieces while it is loading, so that a page or a worker can do something else in between. Each piece is a small document with the next members. `edgePath` has the new option `within`, which leaves out what is outside of a tile: at a large scale that takes much less time, and the edges of two tiles still meet.

## 0.6.0

### Minor Changes

- b2cd3f1: A new package, `@aixm-ts/symbols`, draws AIXM features as aeronautical charts do, by Annex 4 of ICAO. `chartSymbol` has the symbols of navaids, points, airports, obstacles, holdings and lights, as SVG and as plain data for a canvas. `chartStyle` and `edgePath` have the lines of airspaces and routes, `chartRoles` finds the compulsory reporting points, and `aixmIcon` has the icons of AIXM for legends.
