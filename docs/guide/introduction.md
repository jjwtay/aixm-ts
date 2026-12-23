# Introduction

aixm-ts is a set of TypeScript packages for AIXM, the Aeronautical Information
Exchange Model of EUROCONTROL and the FAA. `@aixm-ts/geojson` is
still empty.

| Package                                 | What it is                                           |
| --------------------------------------- | ---------------------------------------------------- |
| [`@aixm-ts/parser`](/packages/parser)   | Parses AIXM 5.1.1 into typed objects, and builds it. |
| [`@aixm-ts/geojson`](/packages/geojson) | Will convert AIXM to GeoJSON.                        |
| [`@aixm-ts/aixm511`](/packages/aixm511) | Types for AIXM 5.1.1 and its Event extension.        |

The types and parsers are generated from the AIXM schemas with
[xmlez](https://github.com/jjwtay/xmlez), and include the GML that AIXM extends.
[gml-ts](https://github.com/jjwtay/gml-ts) will convert the geometries to GeoJSON.

Next: [Getting started](/guide/getting-started).
