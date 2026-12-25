---
"@aixm-ts/aixm511": patch
"@aixm-ts/aixm52": patch
"@aixm-ts/parser": patch
---

Update `@xmlez/*` to 0.18, which makes the parsers faster and smaller. What they read and write stays the same, except for what is listed here:

- The read option `errors` takes `"ignore"`, which reads the same as `"report"` without making reports.
- `onReport` is now also told of the `xsi:type` of an element with `xsi:nil="true"`, which is lost.
- `@xmlez/adapter-fast-xml-parser` 0.18 reads more well-formed documents, such as those that start with `<?xml-stylesheet …?>`, and rejects some with a malformed DOCTYPE.

The new `@xmlez/adapter-sax`, which needs Node.js 22 or later, can be passed to the parsers too and reads faster. Update `@xmlez/adapter-fast-xml-parser` to 0.18 in your project too, so that only one version of `@xmlez/adapter` is installed.
