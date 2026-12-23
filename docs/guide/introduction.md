# Introduction

aixm-ts is a set of TypeScript packages for AIXM, the Aeronautical Information
Exchange Model of EUROCONTROL and the FAA. The packages are still empty.

| Package                                 | What it is                                                 |
| --------------------------------------- | ---------------------------------------------------------- |
| [`@aixm-ts/parser`](/packages/parser)   | Will parse AIXM into typed objects, and build it.          |
| [`@aixm-ts/geojson`](/packages/geojson) | Will convert AIXM to GeoJSON.                              |
| [`@aixm-ts/aixm511`](/packages/aixm511) | Will have the types of AIXM 5.1.1 and its Event extension. |

The types and parsers will be generated from the AIXM schemas with
[xmlez](https://github.com/jjwtay/xmlez), and include the GML that AIXM extends.
[gml-ts](https://github.com/jjwtay/gml-ts) will convert the geometries to GeoJSON.

Next: [Getting started](/guide/getting-started).
