/**
 * Entry point `@aixm-ts/parser/aixm511`: a parse and a build function for each
 * global element of AIXM 5.1.1, typed by `@aixm-ts/aixm511`, and what is needed
 * to read AIXM 5.1 with them. Re-exports only.
 *
 * `parseAIXMBasicMessage` here takes the place of the generated one, for its defaults.
 */
export * from "./generated/aixm511.xml.js";
export { parseAIXMBasicMessage } from "./internal/parse-message511.js";
export { aixm51Namespaces } from "./internal/aixm51-namespaces.js";
