# @aixm-ts/parser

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
