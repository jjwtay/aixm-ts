/** The types of reading a message in pieces. */
import type { XmlReadOptions } from "@xmlez/adapter";

/** Options of {@link parseAixmStream}. */
export interface ParseAixmStreamOptions extends XmlReadOptions {
  /**
   * How many characters of the file a piece has before the next one begins. A
   * member is never cut, so a piece can be longer. Shorter pieces come sooner and
   * take less memory.
   *
   * @defaultValue `65_536`
   */
  readonly pieceLength?: number;
  /**
   * The most characters that a piece can have. A single member can be as long as
   * the file, and would then fill the memory. A longer one is rejected with an
   * `XmlParseError`. Set it lower where strangers send files, and to `Infinity`
   * for no limit.
   *
   * @defaultValue `50_000_000`
   */
  readonly maxPieceLength?: number;
}
