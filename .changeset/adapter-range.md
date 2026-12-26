---
"@aixm-ts/aixm511": patch
"@aixm-ts/aixm52": patch
"@aixm-ts/parser": patch
---

Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters of `@xmlez` does not get further copies of it. With several copies, `error instanceof XmlParseError` is `false` for an error of the adapter.
