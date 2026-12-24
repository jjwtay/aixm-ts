# Getting started

Nothing is published to npm yet. To work on the packages, see
[Contributing](/guide/contributing). Once it is, AIXM 5.1.1 is read and written like this:

```ts
import { buildAIXMBasicMessage, parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";

const message = parseAIXMBasicMessage(xml, fastXmlParserAdapter, {
  onReport: ({ path, message }) => console.warn(path, message),
});
for (const { AbstractAIXMFeature: feature } of message.hasMember) {
  if (feature?.kind === "AirportHeliport") {
    for (const { AirportHeliportTimeSlice: slice } of feature.timeSlice) {
      console.log(slice.interpretation, slice.designator?.value, slice.name?.value);
    }
  }
}
const again = buildAIXMBasicMessage(message, fastXmlParserAdapter);
```

To GeoJSON, with a feature for each geometry:

```ts
import { toGeoJson } from "@aixm-ts/geojson";

const geojson = toGeoJson(message);
```

See [`@aixm-ts/geojson`](/packages/geojson) for what the features have.

See [what is lost](/packages/parser#what-is-lost) before you write a document that you read.
