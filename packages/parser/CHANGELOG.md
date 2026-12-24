# @aixm-ts/parser

## 0.3.0

### Minor Changes

- ccd890e: AIXM 5.2, without an Event extension, since none is published: its types in `@aixm-ts/aixm52`, its parser in `@aixm-ts/parser/aixm52`, and its conversion by `toGeoJson`. `parseAixm` reads it too, so compare `document.version` before you use the message as one of AIXM 5.1.1 only.
- d361c70: Add `timeSlicesAt`, which finds the baseline and the temporary deltas of a feature that are valid at a moment, and `indexFeatures`, which follows the links between the features of a message.

### Patch Changes

- Updated dependencies [ccd890e]
  - @aixm-ts/aixm52@0.3.0
  - @aixm-ts/aixm511@0.3.0

## 0.2.0

### Minor Changes

- 725c0eb: Add `parseAixm`, `buildAixm` and `detectAixmVersion` to the main entry point, which was empty. `parseAixm` finds out the version of a message, and reads AIXM 5.1.1 and 5.1.
- 19cc9a8: Read messages of AIXM 5.1 into the types of AIXM 5.1.1: give `aixm51Namespaces` of `@aixm-ts/parser/aixm511` as the read option `namespaceAliases`.

### Patch Changes

- @aixm-ts/aixm511@0.2.0

## 0.1.0

### Minor Changes

- 9220719: Types for AIXM 5.1.1 with both versions of its Event extension, and a parse and a build function for each of its global elements in `@aixm-ts/parser/aixm511`.

### Patch Changes

- Updated dependencies [9220719]
  - @aixm-ts/aixm511@0.1.0
