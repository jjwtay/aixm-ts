<h1 align="center">
  <!-- One image with its own background: a <picture> follows the color scheme of the system, which can differ from the theme of GitHub. -->
  <img src="docs/public/logo-banner.svg" alt="aixm-ts" height="120">
</h1>

Typed AIXM for TypeScript: types generated from the AIXM schemas, a parser and
builder, GeoJSON, and chart symbols. A sibling of [gml-ts](https://github.com/jjwtay/gml-ts),
[kml-ts](https://github.com/jjwtay/kml-ts) and
[gpx-ts](https://github.com/jjwtay/gpx-ts).

**[Documentation](https://jjwtay.github.io/aixm-ts/)**: [getting started](https://jjwtay.github.io/aixm-ts/guide/getting-started) and the
[API reference](https://jjwtay.github.io/aixm-ts/api/).

Early work: the API can still change before version 1.0.

## Packages

| Package                                | What it is                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| [`@aixm-ts/parser`](packages/parser)   | Parses AIXM 5.2, 5.1.1 and 5.1 into typed objects, and builds 5.2 and 5.1.1. |
| [`@aixm-ts/geojson`](packages/geojson) | Converts AIXM to GeoJSON.                                                    |
| [`@aixm-ts/symbols`](packages/symbols) | Draws AIXM features with the symbols of aeronautical charts.                 |
| [`@aixm-ts/aixm511`](packages/aixm511) | Types for AIXM 5.1.1 and its Event extension.                                |
| [`@aixm-ts/aixm52`](packages/aixm52)   | Types for AIXM 5.2.                                                          |

The types and parsers are generated from the AIXM schemas with
[xmlez](https://github.com/jjwtay/xmlez), and include the GML that AIXM extends.
[gml-ts](https://github.com/jjwtay/gml-ts) converts the geometries to GeoJSON.

```sh
npm install @aixm-ts/parser @aixm-ts/geojson @xmlez/adapter-fast-xml-parser
```

```ts
import { buildAixm, parseAixm } from "@aixm-ts/parser";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const document = parseAixm(xml, fastXmlParserAdapter, {
  onReport: ({ path, message }) => console.warn(path, message),
});
for (const { AbstractAIXMFeature: feature } of document.message.hasMember) {
  if (feature?.kind === "AirportHeliport") {
    for (const { AirportHeliportTimeSlice: slice } of feature.timeSlice) {
      console.log(slice.interpretation, slice.designator?.value, slice.name?.value);
    }
  }
}
const again = buildAixm(document, fastXmlParserAdapter);
```

In a browser, use [another adapter](packages/parser#in-the-browser):
`fastXmlParserAdapter` does not load there.

To GeoJSON, with a feature for each geometry:

```ts
import { toGeoJson } from "@aixm-ts/geojson";

const geojson = toGeoJson(document.message);
```

To chart symbols, as SVG or as plain data for a canvas:

```ts
import { chartSymbol } from "@aixm-ts/symbols";

const symbol = chartSymbol({ "@type": "Navaid", type: "VOR_DME", designator: "KAV" });
```

## Development

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run smoke       # uses the built packages in plain Node.js
npm run docs:build  # the documentation site, into docs/.vitepress/dist
npm run check       # all of the above, as CI runs them
```

The conventions are in [AGENTS.md](AGENTS.md). Releases are versioned with
[changesets](https://github.com/changesets/changesets); see
[Contributing](docs/guide/contributing.md#releasing).

## License

[MIT](LICENSE). It covers the code of this repository, and not the files that others
wrote, which keep their own terms:

- the XML Schemas in `schemas/`, of EUROCONTROL and the FAA, and of the Open Geospatial
  Consortium;
- the AIXM files of EUROCONTROL and the FAA that the tests read, in
  `packages/parser/tests/fixtures/`.

The generated modules have text of the schemas. The notices for it are in the
`THIRD-PARTY-NOTICES.md` of the packages that have such modules.
