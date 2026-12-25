# @aixm-ts/geojson

## 0.4.1

### Patch Changes

- 26aec2c: Update `@gml-ts/*` to 0.9. An install no longer gets further copies of `@xmlez/adapter` in version 0.13. The GeoJSON stays the same.
- Updated dependencies [b0a8d2f]
  - @aixm-ts/parser@0.4.1

## 0.4.0

### Minor Changes

- 9f8e68b: The option `errors` of `toGeoJson` takes `"ignore"`, as `parseAixm` does: a geometry that cannot be converted is left out without a report.

### Patch Changes

- Updated dependencies [9f8e68b]
  - @aixm-ts/parser@0.4.0

## 0.3.0

### Minor Changes

- ccd890e: AIXM 5.2, without an Event extension, since none is published: its types in `@aixm-ts/aixm52`, its parser in `@aixm-ts/parser/aixm52`, and its conversion by `toGeoJson`. `parseAixm` reads it too, so compare `document.version` before you use the message as one of AIXM 5.1.1 only.

### Patch Changes

- Updated dependencies [ccd890e]
- Updated dependencies [d361c70]
  - @aixm-ts/parser@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [725c0eb]
- Updated dependencies [19cc9a8]
  - @aixm-ts/parser@0.2.0

## 0.1.0

### Minor Changes

- 3dda456: `toGeoJson` converts an AIXM 5.1.1 message to GeoJSON, with arcs and circles given by their centre and links between geometries.

### Patch Changes

- Updated dependencies [9220719]
  - @aixm-ts/parser@0.1.0
