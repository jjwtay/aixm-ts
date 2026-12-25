---
"@aixm-ts/geojson": minor
"@aixm-ts/parser": minor
---

`toGeoJson` has the option `date`: it converts the state of each feature at that moment, with the temporary changes in it, in the place of every time slice. `"@changes"` in the properties has the names of what is temporary. Without the option every time slice is converted, as before.

A link to a geometry is now followed in its own feature first. That matters for messages put together from several files, which can have the same `gml:id`.

The new entry point `@aixm-ts/parser/features` has `indexFeatures`, `timeSlicesAt` and `stateAt`, and loads no parser.
