# @aixm-ts/parser

## 0.8.1

### Patch Changes

- 05b7934: Reports and paths that are easier to use. What is read and written, the types, and which files are accepted stay the same.

  - **An unknown extension is no longer reported as an error.** With `errors: "report"`, an extension of a country or a vendor in a time slice of AIXM 5.1.1 or 5.1 was `invalid`, with the path of the `aixm:extension` around it. It is `unknownElement` now, with its own path, as without that option. In the airways of the FAA that was so for every time slice with an extension.
  - **The index in a path counts the elements with the same name,** where elements of several names can be mixed, such as the segments of a curve. The second `gml:GeodesicString`, with a `gml:LineStringSegment` before it, is now `segments/GeodesicString[1]`, and was `segments/GeodesicString[2]`.

- @aixm-ts/aixm511@0.8.1
  - @aixm-ts/aixm52@0.8.1

## 0.8.0

### Minor Changes

- c0ad823: Read the AIXM files of the FAA, those of `aixm5.1.zip` of its NASR subscription. `parseAixm` and `parseAixmStream` read their `<faa:SubscriberFile>` as an ordinary message, and `detectAixmVersion` gives `"5.1"` for it.

  Links that are written as a path to a `gml:id`, as in these files, are followed like `#` and the `gml:id`: by `indexFeatures`, `toGeoJson` and `chartRoles`. The new `gmlIdOf` of `@aixm-ts/parser` gives the `gml:id` of such a link.

  - **`toGeoJson` gives one more property,** `@id`, with the `gml:id` of the feature.
  - **`chartRoles` follows links to a `gml:id` too.** Until now it only followed those to a UUID. The key of a feature without an `@identifier` is `#` and its `@id`.

### Patch Changes

- @aixm-ts/aixm511@0.8.0
  - @aixm-ts/aixm52@0.8.0

## 0.7.0

### Minor Changes

- d00ee7f: `parseAixmStream` reads a message in pieces while it is loading, so that a page or a worker can do something else in between. Each piece is a small document with the next members. `edgePath` has the new option `within`, which leaves out what is outside of a tile: at a large scale that takes much less time, and the edges of two tiles still meet.

### Patch Changes

- @aixm-ts/aixm511@0.7.0
  - @aixm-ts/aixm52@0.7.0

## 0.6.0

### Minor Changes

- b523e25: Read files that were rejected because of an extension of a country or a vendor, or an empty number, boolean or code. `parseAixm`, and `parseAIXMBasicMessage` of `@aixm-ts/parser/aixm511` and `/aixm52`, now leave these out and tell `onReport`. **What is left out is lost when the message is written again.** To reject such files as before, give the options `unknownMembers: "error"` and `emptyScalars: "error"`. The parse functions of single elements stay strict.

  The types are the same, with `@xmlOpenGroup` tags in their comments.

### Patch Changes

- Updated dependencies [b523e25]
  - @aixm-ts/aixm511@0.6.0
  - @aixm-ts/aixm52@0.6.0

## 0.5.1

### Patch Changes

- 55838a0: Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters of `@xmlez` does not get further copies of it. With several copies, `error instanceof XmlParseError` is `false` for an error of the adapter.
- Updated dependencies [55838a0]
  - @aixm-ts/aixm511@0.5.1
  - @aixm-ts/aixm52@0.5.1

## 0.5.0

### Minor Changes

- 2c1e6e8: `toGeoJson` has the option `date`: it converts the state of each feature at that moment, with the temporary changes in it, in the place of every time slice. `"@changes"` in the properties has the names of what is temporary. Without the option every time slice is converted, as before.

  A link to a geometry is now followed in its own feature first. That matters for messages put together from several files, which can have the same `gml:id`.

  The new entry point `@aixm-ts/parser/features` has `indexFeatures`, `timeSlicesAt` and `stateAt`, and loads no parser.

- abb6040: Add `stateAt`, which gives the state of a feature at a moment: its baseline with the temporary changes in it, such as those of a digital NOTAM. It also tells which properties are temporary, and which permanent changes the baseline does not have yet.

### Patch Changes

- @aixm-ts/aixm511@0.5.0
  - @aixm-ts/aixm52@0.5.0

## 0.4.1

### Patch Changes

- b0a8d2f: The README says which adapter to use in a browser: `saxAdapter` of `@xmlez/adapter-sax`, since `fastXmlParserAdapter` does not load there.
- @aixm-ts/aixm511@0.4.1
  - @aixm-ts/aixm52@0.4.1

## 0.4.0

### Patch Changes

- 9f8e68b: Update `@xmlez/*` to 0.18, which makes the parsers faster and smaller. What they read and write stays the same, except for what is listed here:

  - The read option `errors` takes `"ignore"`, which reads the same as `"report"` without making reports.
  - `onReport` is now also told of the `xsi:type` of an element with `xsi:nil="true"`, which is lost.
  - `@xmlez/adapter-fast-xml-parser` 0.18 reads more well-formed documents, such as those that start with `<?xml-stylesheet …?>`, and rejects some with a malformed DOCTYPE.

  The new `@xmlez/adapter-sax`, which needs Node.js 22 or later, can be passed to the parsers too and reads faster. Update `@xmlez/adapter-fast-xml-parser` to 0.18 in your project too, so that only one version of `@xmlez/adapter` is installed.

- Updated dependencies [9f8e68b]
  - @aixm-ts/aixm511@0.4.0
  - @aixm-ts/aixm52@0.4.0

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
