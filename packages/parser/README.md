# @aixm-ts/parser

> Not on npm yet.

Parses AIXM into the types of [`@aixm-ts/aixm511`](../aixm511), and builds it.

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

`@aixm-ts/parser/aixm511` has a parse and a build function for each global element of
AIXM 5.1.1, of its Event extension and of GML 3.2.1. The entry point `@aixm-ts/parser`
is still empty: it will choose the version of a document.

## What is lost

`onReport` is called for whatever a document has and the result does not. Pass it to
find out. In particular:

- **`nilReason`:** an element with `xsi:nil="true"` is read as `null`, without the
  `nilReason` that says why it has no value, such as `unknown` or `inapplicable`. AIXM
  uses it a lot. What is built from the result does not have it.
- **What the schema does not have:** it is left out. Extensions other than Event,
  such as GNSS, are such content.

The `xsi:schemaLocation` of a document is left out without a report.
