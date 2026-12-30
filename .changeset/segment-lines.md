---
"@aixm-ts/geojson": minor
---

The new option `segmentLines` of `toGeoJson` gives a `RouteSegment` without a `curveExtent` a line from its start to its end, as the files of the FAA need it. It is off by default. The line is not in the file, so the property `@madeFrom` tells it. For files that are read in pieces, `segmentLine` makes the line from positions that you kept.
