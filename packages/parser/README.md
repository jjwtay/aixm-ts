# @aixm-ts/parser

Parses AIXM into the types of [`@aixm-ts/aixm52`](../aixm52) and
[`@aixm-ts/aixm511`](../aixm511), and builds it.

**Documentation:** [getting started](https://jjwtay.github.io/aixm-ts/guide/getting-started) and the
[API reference](https://jjwtay.github.io/aixm-ts/api/parser).

```sh
npm install @aixm-ts/parser @xmlez/adapter-fast-xml-parser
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

`parseAixm` reads an `<AIXMBasicMessage>` of AIXM 5.2, 5.1.1 or 5.1, and
[the files of the FAA](#the-files-of-the-faa). It rejects anything else. `document.version` is the version of the types: `"5.2"`, or `"5.1.1"` for both of the
others. Compare it to get the types of one version. What the versions have in common needs
no comparison, as above. `detectAixmVersion(xml, adapter)` tells what the document itself is.

## A faster adapter

`@xmlez/adapter-sax` reads the same documents in less than half of the time. It needs Node.js 22
or later, and is stricter about XML that is not well-formed. Pass its `saxAdapter` in place
of `fastXmlParserAdapter`:

```ts
import { parseAixm } from "@aixm-ts/parser";
import { saxAdapter } from "@xmlez/adapter-sax";

const document = parseAixm(xml, saxAdapter);
```

[Its README](https://github.com/jjwtay/xmlez/tree/main/packages/adapter-sax#readme) lists
where the two differ.

## Reading a file in pieces

`parseAixm` needs the whole file as one string and reads it in one step. For the data of a country that can
take seconds, in which a page or a worker does nothing else. `parseAixmStream` reads it in pieces instead,
while it is still loading:

```ts
import { parseAixmStream } from "@aixm-ts/parser";
import { saxAdapter } from "@xmlez/adapter-sax";

const response = await fetch("https://example.com/country.xml");
for await (const { version, message } of parseAixmStream(response.body ?? [], saxAdapter)) {
  for (const { AbstractAIXMFeature: feature } of message.hasMember) {
    console.log(feature?.kind, feature?.identifier?.value);
  }
}
```

- Each piece is a small document, as `parseAixm` gives it, with the next members of the message. What is in
  front of the members, such as `messageMetadata` and `boundedBy`, is in every piece.
- **What belongs together can be in different pieces:** the baseline of a feature and a temporary change to it,
  or a link and what it leads to. Put the `hasMember` of all pieces together first for these, or the result can
  be wrong without an error:
  - `indexFeatures` and `stateAt`
  - `toGeoJson` of `@aixm-ts/geojson` with the option `date`, or with `#` links between geometries of different
    members
  - `chartRoles` of `@aixm-ts/symbols`, for which the GeoJSON properties of the features of all pieces are enough
- `break` stops reading, and cancels the stream.
- `pieceLength` sets how many characters of the file a piece has, 65,536 when it is not given.
  `maxPieceLength` limits the memory that a file can take that has one very long member: 50,000,000
  characters.
- All options of `parseAixm` work too. An error comes with the piece that it is in, after the pieces before it.

## The files of the FAA

The FAA publishes AIXM 5.1 in `aixm5.1.zip` of its NASR subscription, with a message of its own: a
`<faa:SubscriberFile>` with `<faa:Member>`. `parseAixm` and `parseAixmStream` read it as an
`<AIXMBasicMessage>` with `hasMember`, into the types of 5.1.1:

```ts
import { createReadStream } from "node:fs";

import { parseAixmStream } from "@aixm-ts/parser";
import { saxAdapter } from "@xmlez/adapter-sax";

for await (const { message } of parseAixmStream(createReadStream("NAV_AIXM.xml"), saxAdapter)) {
  console.log(message.hasMember.length);
}
```

- **Use `parseAixmStream`,** at least for `APT_AIXM.xml`: it has more than 700 MB, which is too long for
  one string.
- **The features have no `identifier`,** only an `id`, and link to each other by paths to it. `indexFeatures`
  follows them. Some lead to features that are not in the file.
- **The segments of routes have no line,** but `@aixm-ts/geojson` can
  [make one](../geojson#segments-of-routes-without-a-line) from their ends.
- **What is left out:** the attributes of the message, such as `validFrom`, the extensions of the FAA, and a
  few elements that AIXM 5.1 does not have, such as `typePcnPcr`. `onReport` tells of all of them.
- **The names are those of an ordinary message,** also in the paths of errors and reports:
  `/AIXMBasicMessage/hasMember[0]`. `buildAixm` writes such a message, of AIXM 5.1.1.
- The entry point for AIXM 5.1.1 only does not read these files.

## In the browser

Use `saxAdapter` of `@xmlez/adapter-sax` in a web page or a web worker, as above.
`fastXmlParserAdapter` does not load there: it fails with
[`Buffer is not defined`](https://github.com/jjwtay/xmlez/issues/29), unless your
application has a stand-in for the `Buffer` of Node.js.

In a page, but not in a worker, `domParserAdapter` of `@xmlez/adapter-domparser` works too.
It uses the `DOMParser` of the browser, and is slower.

## Time slices and links

A feature has its properties in time slices, and links to other features by UUID.
`timeSlicesAt` finds what is valid at a moment, and `indexFeatures` follows the links:

```ts
import { indexFeatures, timeSlicesAt } from "@aixm-ts/parser";

const index = indexFeatures(document.message);
const now = new Date();
for (const { AbstractAIXMFeature: feature } of document.message.hasMember) {
  if (feature?.kind === "Runway") {
    const { baseline, tempDeltas } = timeSlicesAt(feature, now);
    const [airport] = index.find(baseline?.associatedAirportHeliport);
    console.log(baseline?.designator?.value, airport?.kind, tempDeltas.length);
  }
}
```

- **`baseline`** is the one that began last of those that are valid. The end of a baseline
  is often left open, also when there is a next one. Corrections and cancellations count.
- **`tempDeltas`** are the temporary changes, such as those of a digital NOTAM. Each has
  only the properties that change, and they are not merged into the baseline:
  [`stateAt`](#the-state-at-a-moment) does that.
- **`find`** returns a list. It is empty when the feature is not in the message, and has
  several entries when several members have time slices of the feature. `timeSlicesAt`
  takes such a list too.
- **Links to a `gml:id`** are followed too: `#RWY_1`, and a path such as
  `#/m:AIXMBasicMessage/m:hasMember/aixm:Runway[@gml:id='RWY_1']`. `gmlIdOf` gives the
  `gml:id` of such a link, to follow it yourself. It is of one file only.

Both work with the messages of every version, from `parseAixm` or an entry point for one
version.

## The state at a moment

`stateAt` answers what a feature is like at a moment: its baseline, with the temporary
changes in the place of what they change. A digital NOTAM often comes without the baseline,
so give it the features of both messages:

```ts
import { indexFeatures, stateAt } from "@aixm-ts/parser";

const permanent = indexFeatures(baselineDocument.message);
for (const { AbstractAIXMFeature: feature } of notamDocument.message.hasMember) {
  if (feature?.kind === "AirportHeliport") {
    const same = permanent
      .find(feature.identifier?.value ?? "")
      .filter((other) => other.kind === "AirportHeliport");
    const { state, changes, pendingChanges } = stateAt([...same, feature], new Date());
    console.log(state?.name?.value, state?.availability?.length);
    console.log(
      changes.map(({ property }) => property),
      pendingChanges.length,
    );
  }
}
```

- **`state`** has the type of the time slices of the feature, and the interpretation
  `SNAPSHOT`. It is `undefined` when no baseline is valid then.
- **`changes`** is what is temporary: each property, and the time slice that changes it.
- **`pendingChanges`** are the permanent deltas that the baseline does not have yet. They are
  not in `state`: when there are any, get a newer baseline.

It goes by the
[Temporality Concept](https://aixm.aero/sites/default/files/imce/AIXM511/aixm_temporality_1.1.pdf)
of AIXM. In particular:

- **A change replaces the whole property,** also a list or an object. So a temporary note
  takes the place of all notes of the baseline.
- **What is taken away is `null`,** or `[null]` for a list.
- **Schedules are not evaluated:** an `availability` with a `timeInterval` stays as it is.

`toGeoJson` of `@aixm-ts/geojson` has the option `date` for a map of these states.

`@aixm-ts/parser/features` has `stateAt`, `timeSlicesAt` and `indexFeatures` without any
parser. Import them from there when you read with an entry point for one version, as below.

## One version only

`@aixm-ts/parser/aixm511` has a parse and a build function for each global element of
AIXM 5.1.1, of its Event extension and of GML 3.2.1, and `@aixm-ts/parser/aixm52` the same
for AIXM 5.2. Use them for something else than a message, such as a single feature, or to
keep the other version out of a bundle, which makes it about half as large:

```ts
import { buildAIXMBasicMessage, parseAIXMBasicMessage } from "@aixm-ts/parser/aixm511";

const message = parseAIXMBasicMessage(xml, fastXmlParserAdapter);
const again = buildAIXMBasicMessage(message, fastXmlParserAdapter);
```

## AIXM 5.1

AIXM 5.1.1 has every feature and property of AIXM 5.1, in other namespaces. `parseAixm`
reads both into the same types. The functions of `@aixm-ts/parser/aixm511` reject AIXM 5.1
by default, and read it with this option:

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
  such an element are lost too, such as an `xlink:href` or an `xsi:type`.
- **What the schema does not have:** it is left out, [extensions](#extensions) included.
- **Empty values:** a number, boolean or code without a value, such as
  `<aixm:horizontalAccuracy/>`, is read as if it were not there.

The `xsi:schemaLocation` of a document is left out without a report.

### What is left out by default

`parseAixm`, and `parseAIXMBasicMessage` of both versions, read a file although it has an
unknown extension or an empty value. **Both are lost when the document is written again**,
and without `onReport` nothing tells you. To reject such files:

```ts
const document = parseAixm(xml, fastXmlParserAdapter, {
  unknownMembers: "error",
  emptyScalars: "error",
});
```

The other parse functions of the entry points for one version, those for single elements,
are strict. Give them `unknownMembers: "leaveOut"` and `emptyScalars: "absent"` to read the
same way.

Whatever else is not valid, such as a misspelled extension, an empty required value or a
number with letters in it, still rejects the file. To leave out that too:

```ts
const document = parseAixm(xml, fastXmlParserAdapter, {
  errors: "report",
  onReport: ({ path, message }) => console.warn(path, message),
});
```

This can leave out a whole feature because of one value, so look at the reports. Their
`reason` tells what is wrong with the file, such as `invalid`, from what is only not known,
such as `unknownElement` for the extension of a vendor. `errors: "ignore"` reads the same
without making them.

## Extensions

This is about AIXM 5.1.1 and 5.1. No Event extension is published for AIXM 5.2, so any
extension in it is an unknown one: see the end of this section.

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
left out, and the rest of the file is read. `onReport` tells which. AIXM 5.2 has an empty
object in its place in `extension`. What is left out **is lost when the document is written
again**. To reject such a file of AIXM 5.1.1 or 5.1 instead, see
[what is left out by default](#what-is-left-out-by-default).
