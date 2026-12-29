# @aixm-ts/symbols

## 0.7.0

### Minor Changes

- d00ee7f: `parseAixmStream` reads a message in pieces while it is loading, so that a page or a worker can do something else in between. Each piece is a small document with the next members. `edgePath` has the new option `within`, which leaves out what is outside of a tile: at a large scale that takes much less time, and the edges of two tiles still meet.

## 0.6.0

### Minor Changes

- b2cd3f1: A new package, `@aixm-ts/symbols`, draws AIXM features as aeronautical charts do, by Annex 4 of ICAO. `chartSymbol` has the symbols of navaids, points, airports, obstacles, holdings and lights, as SVG and as plain data for a canvas. `chartStyle` and `edgePath` have the lines of airspaces and routes, `chartRoles` finds the compulsory reporting points, and `aixmIcon` has the icons of AIXM for legends.
