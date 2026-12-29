---
"@aixm-ts/aixm511": minor
"@aixm-ts/aixm52": minor
"@aixm-ts/parser": minor
---

Read files that were rejected because of an extension of a country or a vendor, or an empty number, boolean or code. `parseAixm`, and `parseAIXMBasicMessage` of `@aixm-ts/parser/aixm511` and `/aixm52`, now leave these out and tell `onReport`. **What is left out is lost when the message is written again.** To reject such files as before, give the options `unknownMembers: "error"` and `emptyScalars: "error"`. The parse functions of single elements stay strict.

The types are the same, with `@xmlOpenGroup` tags in their comments.
