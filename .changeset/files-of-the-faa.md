---
"@aixm-ts/parser": minor
"@aixm-ts/geojson": minor
"@aixm-ts/symbols": minor
---

Read the AIXM files of the FAA, those of `aixm5.1.zip` of its NASR subscription. `parseAixm` and `parseAixmStream` read their `<faa:SubscriberFile>` as an ordinary message, and `detectAixmVersion` gives `"5.1"` for it.

Links that are written as a path to a `gml:id`, as in these files, are followed like `#` and the `gml:id`: by `indexFeatures`, `toGeoJson` and `chartRoles`. The new `gmlIdOf` of `@aixm-ts/parser` gives the `gml:id` of such a link.

- **`toGeoJson` gives one more property,** `@id`, with the `gml:id` of the feature.
- **`chartRoles` follows links to a `gml:id` too.** Until now it only followed those to a UUID. The key of a feature without an `@identifier` is `#` and its `@id`.
