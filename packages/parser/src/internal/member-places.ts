/** Turns the places in a piece of a message into those in the file. */
import { type XmlContinued, XmlDataError, type XmlReadReport } from "@xmlez/adapter";

import { ordinaryName } from "./faa-message.js";

/** The path to an element directly in the message. There is no index when the piece has one with its name. */
const DIRECT = /^(?<start>\/[^/]+\/(?<name>[^/@[]+))(?:\[(?<index>\d+)\])?(?=\/|$)/;

/** Corrects what a parser says about one piece. */
export class MemberPlaces {
  readonly #before: XmlContinued["before"];
  readonly #told: Set<string>;
  /** Those that have the place in the file already. An `onReport` can throw them. */
  readonly #correct = new WeakSet<XmlDataError>();

  /**
   * @param message - The message, when it goes on from the piece before.
   * @param told - What was reported beside the members. It is the same set for all pieces of a file.
   */
  constructor(message: XmlContinued | undefined, told: Set<string>) {
    this.#before = message?.before ?? new Map();
    this.#told = told;
  }

  /** How many elements with the name were in the pieces before, and are not in this one. */
  #countBefore(name: string): number {
    return [...this.#before]
      .map(([full, count]) => [ordinaryName(full), count] as const)
      .filter(([full]) => full.slice(full.indexOf("}") + 1) === name)
      .reduce((sum, [, count]) => sum + count, 0);
  }

  #placeOf(path: string): string {
    return path.replace(DIRECT, (whole, start: string, name: string, index = "0") => {
      const before = this.#countBefore(name);
      return before === 0 ? whole : `${start}[${Number(index) + before}]`;
    });
  }

  /** The error with the place in the file. */
  error(error: XmlDataError): XmlDataError {
    const path = this.#placeOf(error.path);
    if (path === error.path || this.#correct.has(error)) {
      return error;
    }
    const corrected = new XmlDataError(path, error.reason, { cause: error });
    this.#correct.add(corrected);
    return corrected;
  }

  /**
   * The report with the place in the file, or `undefined` when there was one already: what is in front
   * of the members is in each piece.
   */
  report(report: XmlReadReport): XmlReadReport | undefined {
    const path = this.#placeOf(report.path);
    if (DIRECT.exec(path)?.groups?.name !== "hasMember") {
      const key = `${report.reason} ${path} ${report.message}`;
      if (this.#told.has(key)) {
        return undefined;
      }
      this.#told.add(key);
    }
    if (report.error === undefined) {
      return { ...report, path };
    }
    // The message of the report is that of the error, which has the place too.
    const error = this.error(report.error);
    return { ...report, path, message: error.message, error };
  }
}
