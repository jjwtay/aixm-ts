# aixm-ts

Typed AIXM for TypeScript: types generated from the AIXM schemas, a parser and
builder, and GeoJSON. A sibling of [gml-ts](https://github.com/jjwtay/gml-ts),
[kml-ts](https://github.com/jjwtay/kml-ts) and
[gpx-ts](https://github.com/jjwtay/gpx-ts).

This is a scaffold: the packages are empty, and nothing is on npm.

## Packages

| Package                                | What it is                                                 |
| -------------------------------------- | ---------------------------------------------------------- |
| [`@aixm-ts/parser`](packages/parser)   | Will parse AIXM into typed objects, and build it.          |
| [`@aixm-ts/geojson`](packages/geojson) | Will convert AIXM to GeoJSON.                              |
| [`@aixm-ts/aixm511`](packages/aixm511) | Will have the types of AIXM 5.1.1 and its Event extension. |

The types and parsers will be generated from the AIXM schemas with
[xmlez](https://github.com/jjwtay/xmlez), and include the GML that AIXM extends.
[gml-ts](https://github.com/jjwtay/gml-ts) will convert the geometries to GeoJSON.

## Plan

1. AIXM 5.1.1, with Event: types and parser, tested with real files.
2. AIXM 5.2, and the detection of the version.
3. Helpers: features by UUID, links between them, and the time slice of a date.
4. GeoJSON, and the first release.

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

[MIT](LICENSE).
