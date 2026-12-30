# Getting started

```sh
npm install @aixm-ts/parser @aixm-ts/geojson @xmlez/adapter-fast-xml-parser
```

AIXM is read and written like this. The version is found out: AIXM 5.2, 5.1.1 and
5.1 are read, the last two both into the types of 5.1.1. See [AIXM versions](/guide/versions).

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

In Node.js 22 and later there is [a faster adapter](/packages/parser#a-faster-adapter).
**In a browser** use that one too: `fastXmlParserAdapter`
[does not load there](/packages/parser#in-the-browser).

**Extensions that are not known and empty values are left out**, and lost when the message is
written again. `onReport` tells of them. To reject such files, see
[what is left out by default](/packages/parser#what-is-left-out-by-default).

To GeoJSON, with a feature for each geometry:

```ts
import { toGeoJson } from "@aixm-ts/geojson";

const geojson = toGeoJson(document.message);
```

See [`@aixm-ts/geojson`](/packages/geojson) for what the features have.

To draw them on a map as aeronautical charts do:

```ts
import { chartRoles, chartStyle, chartSymbol } from "@aixm-ts/symbols";

const roles = chartRoles(geojson.features.map(({ properties }) => properties));
for (const { geometry, properties } of geojson.features) {
  const key = properties["@identifier"]?.toLowerCase() ?? `#${properties["@id"]}`;
  const role = roles.get(key) ?? {};
  if (geometry?.type !== "Point") {
    console.log(chartStyle(properties)?.label);
  } else if (!role.isEquipment) {
    console.log(chartSymbol(properties, { role })?.svg);
  }
}
```

[Symbols](/guide/symbols) shows what they look like, and [`@aixm-ts/symbols`](/packages/symbols) has the details.

To find the time slices that are valid at a moment, and to follow the links between
features, see [time slices and links](/packages/parser#time-slices-and-links).

See [what is lost](/packages/parser#what-is-lost) before you write a document that you read.
