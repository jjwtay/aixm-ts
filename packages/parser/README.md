# @aixm-ts/parser

Parses AIXM into the types of [`@aixm-ts/aixm511`](../aixm511), and builds it.

```sh
npm install @aixm-ts/parser @xmlez/adapter-fast-xml-parser
```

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

## AIXM 5.1

AIXM 5.1.1 has every feature and property of AIXM 5.1, in other namespaces. A message of
AIXM 5.1 is rejected by default. To read it into the same types, and those of 5.1.1 as
before:

```ts
import { aixm51Namespaces, parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";

const message = parseAIXMBasicMessage(xml, fastXmlParserAdapter, {
  namespaceAliases: aixm51Namespaces,
});
```

- **What is built is AIXM 5.1.1**, also when AIXM 5.1 was read.
- **Codes are kept as they are written.** AIXM 5.1.1 corrects a few, such as `VFR_RVMS`
  to `VFR_RVSM`. The mapping scripts of EUROCONTROL,
  [mapping_511_51](https://github.com/aixm/mapping_511_51), have the list.

## What is lost

`onReport` is called for whatever a document has and the result does not. Pass it to
find out. In particular:

- **`nilReason`:** an element with `xsi:nil="true"` is read as `null`, without the
  `nilReason` that says why it has no value, such as `unknown` or `inapplicable`. AIXM
  uses it a lot. What is built from the result does not have it. Other attributes of
  such an element are lost too, such as an `xlink:href`.
- **What the schema does not have:** it is left out, except for extensions.

The `xsi:schemaLocation` of a document is left out without a report.

## Extensions

Both versions of the Event extension are read and written. They have different
namespaces, and the `kind` tells them apart: `Event` is of version 2, and
`event51:Event` of version 1, which has the namespace of AIXM 5.1. Older digital NOTAMs
have it, with a `textNOTAM` and an `encoding`.

```ts
if (feature?.kind === "event51:Event") {
  const notams = feature.timeSlice[0]?.EventTimeSlice.textNOTAM;
}
```

**Any other extension of a time slice**, such as GNSS or that of a country or a vendor, is
an error by default. To leave out only the extension and read the rest:

```ts
const message = parseAIXMBasicMessage(xml, fastXmlParserAdapter, {
  errors: "report",
  onReport: ({ path, message }) => console.warn(path, message),
});
```

This also leaves out whatever else is not valid, so look at the reports.
