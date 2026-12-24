---
"@aixm-ts/aixm52": minor
"@aixm-ts/parser": minor
"@aixm-ts/geojson": minor
---

AIXM 5.2, without an Event extension, since none is published: its types in `@aixm-ts/aixm52`, its parser in `@aixm-ts/parser/aixm52`, and its conversion by `toGeoJson`. `parseAixm` reads it too, so compare `document.version` before you use the message as one of AIXM 5.1.1 only.
