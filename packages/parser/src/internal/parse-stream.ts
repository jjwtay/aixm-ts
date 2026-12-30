import {
  splitXml,
  type XmlAdapter,
  XmlDataError,
  type XmlInput,
  type XmlReadOptions,
} from "@xmlez/adapter";

import type { ParseAixmStreamOptions } from "../stream-types.js";
import type { AixmDocument } from "../types.js";
import { ordinaryName } from "./faa-message.js";
import { MemberPlaces } from "./member-places.js";
import { parseAixm } from "./parse.js";

/** A length that was given as an option. Throws a `RangeError` for one that is none. */
function checked(option: string, value: number): number {
  if (!(value > 0)) {
    throw new RangeError(`${option} has to be more than 0: ${value}`);
  }
  return value;
}

/** Parses the XML of a piece, with the places of errors and reports in the file. */
function parsePiece(
  xml: string,
  adapter: XmlAdapter,
  { onReport, ...options }: XmlReadOptions,
  places: MemberPlaces,
): AixmDocument {
  try {
    return parseAixm(xml, adapter, {
      ...options,
      ...(onReport !== undefined && {
        onReport: (report) => {
          const placed = places.report(report);
          if (placed !== undefined) {
            onReport(placed);
          }
        },
      }),
    });
  } catch (error) {
    throw error instanceof XmlDataError ? places.error(error) : error;
  }
}

/**
 * Reads an AIXM message in pieces, while it arrives. {@link parseAixm} needs the
 * whole file as one string and reads it in one step, which takes seconds for the
 * data of a country. Here a program can do something else between two pieces, such
 * as answer a click, or stop.
 *
 * Each piece is a small {@link AixmDocument} with the next members of the message.
 * What is in front of the members, such as `messageMetadata` and `boundedBy`, is in
 * every piece. A file that is not longer than `pieceLength` gives one piece, which is
 * the document of {@link parseAixm}.
 *
 * **What belongs together can be in different pieces:** the baseline of a feature and
 * a temporary change to it, or a link and what it leads to. Put the `hasMember` of all
 * pieces together first for these, or the result can be wrong without an error:
 *
 * - {@link indexFeatures} and {@link stateAt};
 * - `toGeoJson` of `@aixm-ts/geojson` with the option `date`, or with `#` links between
 *   geometries of different members;
 * - `chartRoles` of `@aixm-ts/symbols`, for which the GeoJSON properties of the features
 *   of all pieces are enough.
 *
 * Errors come when the piece that they are in is asked for, after the pieces before
 * it. The paths in errors and reports are those in the file, as with {@link parseAixm}.
 *
 * @param input - The document: a stream such as the `body` of a `Response`, what
 * `createReadStream` of Node.js gives, or other chunks of text or bytes. Text as
 * one string works too.
 * @param adapter - Parses the XML, such as `fastXmlParserAdapter` from `@xmlez/adapter-fast-xml-parser`.
 * @param options - How the document is read, as for {@link parseAixm}, and how long
 * the pieces are.
 * @returns The pieces, in the order of the file. Each is read when it is asked for.
 * Stopping early, such as with `break`, cancels the stream.
 * @throws The errors of {@link parseAixm}, an `XmlParseError` from `@xmlez/adapter`
 * when the file is cut off, has an encoding that is not known, or a piece is longer
 * than `maxPieceLength`, and a `RangeError` when a length in the options is not more
 * than 0. All reject the promise of the next piece.
 *
 * @example
 * ```ts
 * import { parseAixmStream } from "@aixm-ts/parser";
 * import { saxAdapter } from "@xmlez/adapter-sax";
 *
 * const response = await fetch("https://example.com/country.xml");
 * for await (const { message } of parseAixmStream(response.body ?? [], saxAdapter)) {
 *   for (const { AbstractAIXMFeature: feature } of message.hasMember) {
 *     console.log(feature?.kind, feature?.identifier?.value);
 *   }
 * }
 * ```
 */
export async function* parseAixmStream(
  input: XmlInput,
  adapter: XmlAdapter,
  { pieceLength = 65_536, maxPieceLength = 50_000_000, ...options }: ParseAixmStreamOptions = {},
): AsyncGenerator<AixmDocument, void, undefined> {
  const slices = splitXml(input, {
    roleOf: ({ name }, [root]) => {
      if (root === undefined) {
        return "enter";
      }
      // In another document everything is a part, so that the first piece shows what it is.
      const isBeside =
        ordinaryName(root.name).endsWith("}AIXMBasicMessage") &&
        !ordinaryName(name).endsWith("}hasMember");
      return isBeside ? "keep" : "part";
    },
    batchSize: checked("pieceLength", pieceLength),
    maxDocumentSize: checked("maxPieceLength", maxPieceLength),
  });
  const told = new Set<string>();
  for await (const { xml, continued } of slices) {
    yield parsePiece(xml, adapter, options, new MemberPlaces(continued[0], told));
  }
}
