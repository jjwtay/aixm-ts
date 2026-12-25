---
"@aixm-ts/aixm511": patch
"@aixm-ts/aixm52": patch
"@aixm-ts/parser": patch
---

Update `@xmlez/*` to 0.16, which makes the parsers faster and smaller. What they read and write stays the same. `onReport` is now also told of the `xsi:type` of an element with `xsi:nil="true"`, which is lost. Update `@xmlez/adapter-fast-xml-parser` to 0.16 in your project too, so that only one version of `@xmlez/adapter` is installed.
