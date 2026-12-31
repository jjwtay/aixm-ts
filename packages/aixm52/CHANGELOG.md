# @aixm-ts/aixm52

## 0.8.1

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.0

No changes in this release.

## 0.6.0

### Minor Changes

- b523e25: Read files that were rejected because of an extension of a country or a vendor, or an empty number, boolean or code. `parseAixm`, and `parseAIXMBasicMessage` of `@aixm-ts/parser/aixm511` and `/aixm52`, now leave these out and tell `onReport`. **What is left out is lost when the message is written again.** To reject such files as before, give the options `unknownMembers: "error"` and `emptyScalars: "error"`. The parse functions of single elements stay strict.

  The types are the same, with `@xmlOpenGroup` tags in their comments.

## 0.5.1

### Patch Changes

- 55838a0: Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters of `@xmlez` does not get further copies of it. With several copies, `error instanceof XmlParseError` is `false` for an error of the adapter.

## 0.5.0

No changes in this release.

## 0.4.1

No changes in this release.

## 0.4.0

### Patch Changes

- 9f8e68b: Update `@xmlez/*` to 0.18, which makes the parsers faster and smaller. What they read and write stays the same, except for what is listed here:

  - The read option `errors` takes `"ignore"`, which reads the same as `"report"` without making reports.
  - `onReport` is now also told of the `xsi:type` of an element with `xsi:nil="true"`, which is lost.
  - `@xmlez/adapter-fast-xml-parser` 0.18 reads more well-formed documents, such as those that start with `<?xml-stylesheet …?>`, and rejects some with a malformed DOCTYPE.

  The new `@xmlez/adapter-sax`, which needs Node.js 22 or later, can be passed to the parsers too and reads faster. Update `@xmlez/adapter-fast-xml-parser` to 0.18 in your project too, so that only one version of `@xmlez/adapter` is installed.

## 0.3.0

### Minor Changes

- ccd890e: AIXM 5.2, without an Event extension, since none is published: its types in `@aixm-ts/aixm52`, its parser in `@aixm-ts/parser/aixm52`, and its conversion by `toGeoJson`. `parseAixm` reads it too, so compare `document.version` before you use the message as one of AIXM 5.1.1 only.
