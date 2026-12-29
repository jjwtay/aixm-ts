/**
 * Entry point `@aixm-ts/parser/aixm52`: a parse and a build function for each
 * global element of AIXM 5.2, typed by `@aixm-ts/aixm52`. Re-exports only.
 *
 * `parseAIXMBasicMessage` here takes the place of the generated one, for its defaults.
 */
export * from "./generated/aixm52.xml.js";
export { parseAIXMBasicMessage } from "./internal/parse-message52.js";
