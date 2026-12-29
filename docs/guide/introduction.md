# Introduction

aixm-ts is a set of TypeScript packages for AIXM, the Aeronautical Information
Exchange Model of EUROCONTROL and the FAA.

| Package                                 | What it is                                      |
| --------------------------------------- | ----------------------------------------------- |
| [`@aixm-ts/parser`](/packages/parser)   | Parses AIXM into typed objects, and builds it.  |
| [`@aixm-ts/geojson`](/packages/geojson) | Converts AIXM to GeoJSON.                       |
| [`@aixm-ts/symbols`](/packages/symbols) | Draws AIXM features with the symbols of charts. |
| [`@aixm-ts/aixm511`](/packages/aixm511) | Types for AIXM 5.1.1 and its Event extension.   |
| [`@aixm-ts/aixm52`](/packages/aixm52)   | Types for AIXM 5.2.                             |

The types and parsers are generated from the AIXM schemas with
[xmlez](https://github.com/jjwtay/xmlez), and include the GML that AIXM extends.
[gml-ts](https://github.com/jjwtay/gml-ts) converts the geometries to GeoJSON.

Next: [Getting started](/guide/getting-started).
