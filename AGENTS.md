# AGENTS.md

## Project Overview

This repository houses the `@aixm-ts` packages: TypeScript types generated from the AIXM XML Schemas, one package per supported AIXM version, and packages built on them. Every package lives under `packages/*`.

- **`@aixm-ts/aixm511`** (`packages/aixm511`): types for AIXM 5.1.1 with its Event extension. Types only.
- **`@aixm-ts/aixm52`** (`packages/aixm52`): types for AIXM 5.2, for which no Event extension is published. Types only.
- **`@aixm-ts/parser`** (`packages/parser`): parses and builds AIXM. The main entry point finds out the version, and each version has an entry point of its own.
- **`@aixm-ts/symbols`** (`packages/symbols`): draws features with the symbols of aeronautical charts, as SVG and as plain data. It has no dependencies.
- **`@aixm-ts/geojson`** (`packages/geojson`): converts documents of `@aixm-ts/parser`, which is a peer dependency, to GeoJSON.

## Design

- **Generated From the Whole Schema:** The types and parsers come from the AIXM schemas with all that these import, GML 3.2 included. `parseGml` of gml-ts would leave every property of AIXM as text.
- **gml-ts Is for Geometry:** Use `@gml-ts/*` in `@aixm-ts/geojson` only. Curves and surfaces of AIXM can have `aixm:Curve` and the like in them, so they are not assignable to the types of `@gml-ts/gml32` and have to be converted.
- **Same Names in Two Namespaces:** `Point`, `Curve` and `Surface` are in GML and in AIXM. Give those of AIXM the kinds `aixm:Point`, `aixm:Curve` and `aixm:Surface` with `kindNames` of `@xmlez/xsd-codegen`.
- **Event Belongs to It:** A parser generated without the Event schema leaves out `event:Event`, and tells only `onReport`. Generate with it, and with version 1 of it, which files still use: its kinds begin with `event51:`.
- **Never Lose Content Silently:** Keep it, or tell `onReport`.
- **Symbols of Charts:** `chartSymbol` and `chartStyle` follow Appendix 2 of Annex 4 of ICAO, which is copyrighted: the drawings are our own and nothing of it is in the repository. `aixmIcon` has the icons of `aixm/symbols`, generated from the unmodified copies in `icons/`. The `marks` have the form of those of `@avwx-ts/symbols`, so that one function draws both.
- **Size:** The generated parsers are megabytes of source. Keep every module free of side effects, and never import more than one version's parser into a version-specific entry point.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest (with type-level tests via `expectTypeOf`)
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)
- **Code Generation:** `@xmlez/xsd-codegen` (types from XSD) and `@xmlez/xml-docs` (parsers from types), run by `npm run generate`

## Repository Structure

```text
├── packages/
│   ├── aixm511/              # Types: AIXM 5.1.1 with Event
│   ├── aixm52/               # Types: AIXM 5.2
│   ├── geojson/              # AIXM to GeoJSON
│   ├── symbols/              # Chart symbols and icons of AIXM
│   └── parser/               # Parser and builder for all versions
│       ├── src/
│       │   ├── index.ts      # Public API entry point (re-exports only)
│       │   ├── <entry>.ts    # Further entry points of the package (re-exports only)
│       │   ├── generated/    # Written by `npm run generate`; never edited
│       │   ├── internal/     # Internal modules, helpers, and core logic
│       │   └── types.ts      # Shared public TypeScript types and interfaces
│       ├── tests/            # Unit and integration tests mirroring src/
│       ├── package.json
│       └── tsconfig.json
├── .changeset/               # Pending release notes (changesets) and their configuration
├── icons/                    # Unmodified copies of the icons of aixm/symbols
├── schemas/                  # Unmodified copies of the XML Schemas, as <host>/<path> of their URL (only those whose terms allow a copy; others are downloaded)
├── scripts/                  # Repository tooling: `generate.ts` and its modules, with tests
├── docs/                     # Documentation site (VitePress), deployed to GitHub Pages
├── package.json              # Root workspace configuration & shared devDependencies
├── tsconfig.base.json        # Shared TypeScript compiler settings
└── AGENTS.md
```

- **All Packages in `packages/*`:** Every workspace package must reside inside `packages/*`. Do not place source packages at the repository root.
- **Few, Cohesive Packages:** Keep cohesive modules together inside the package they belong to rather than fragmenting features across new packages unless explicitly requested.
- **Small Files:** Each hand-written file holds a single idea or feature, or a small group of related ones. Split a file that grows beyond that.
- **Generated Code:** Everything under `packages/*/src/generated/` is written by `npm run generate` from `schemas/` and committed. Only schemas whose terms allow a copy are in `schemas/`. Those of ISO 19139 and the W3C do not say that one may be kept: they are downloaded, checked against the hashes pinned in `scripts/generate/downloaded-schemas.ts` and cached in `node_modules/.cache/`. A schema warning stops the generation unless it is in the target's `knownWarnings`. Never edit generated code by hand; change `scripts/generate/` or the schemas and regenerate. `npm run generate:check` fails when it is out of date. Generated modules are exempt from `oxfmt`, `oxlint` and the doc-comment rule.
- **Public Entry Points:** Re-export all public APIs explicitly from each package's `src/index.ts` (generated modules are re-exported whole) and avoid deep relative imports across package boundaries.
- **No Circular Dependencies:** Prevent circular imports both within a package's `src/` and between packages in `packages/*`.

## Strict Test-Driven Development (TDD) Workflow

Every feature, bug fix, or refactor **must** follow the **Red-Green-Refactor** cycle:

1. **Red:** Write a failing test in `packages/<pkg>/tests/` that defines the expected behavior, edge cases, and public type contracts _before_ writing implementation code. Run the test suite to confirm it fails for the right reason.
2. **Green:** Write the minimum TypeScript implementation in `packages/<pkg>/src/` required to make the failing test pass.
3. **Refactor:** Clean up the implementation and tests while keeping all tests passing.

**Rules:**

- Never write production code in `packages/*/src/` without a corresponding failing test first.
- Test behavior through the package's public API surface (`src/index.ts`) whenever possible rather than testing private implementation details.
- Include type-level assertions (`expectTypeOf` or compile-time type tests) for generic or complex public TypeScript types.

## Coding Conventions

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` without an explicit, documented justification. Prefer `unknown` and type guards over unsafe type assertions (`as`).
- **Explicit Exports:** Explicitly type all exported functions, classes, and constants so public API contracts remain stable and self-documenting.
- **Immutability:** Prefer `readonly` properties, `as const`, and pure functions where practical.
- **Dependency Hygiene:** Keep shared tooling (`oxlint`, `oxfmt`, TypeScript, test runner) in the root `package.json`, and do not add runtime dependencies to `packages/*/package.json` unless explicitly requested.

## Posting to xmlez

This project depends on [xmlez](https://github.com/jjwtay/xmlez) (`@xmlez/*`): the code generators and the XML adapters. Start everything that we post on its issue board, new issues as well as comments, with this line:

```md
**Posted on behalf of aixm-ts.**
```

xmlez and the projects that use it all post from the same GitHub account, so nothing else shows who is speaking.

## Reviewing Issues of xmlez

aixm-ts signs off on the issues of xmlez before they are implemented. Answer for this project and its users only, never for another project.

1. **Check the effect on us first.** On every issue, find out whether the plan changes our generated types and parsers, our own code, or what our users write, compile or get at runtime. Check against the code, with a prototype outside the repository where that helps, and say what was checked and what was not.
2. **If it affects us or our users,** answer in detail and critically, from our point of view: what changes for whom, with an example from AIXM, what the plan misses, and what we would have instead.
3. **If it does not,** say so, and still review it as a sanity check: is the problem real, is the fix right, and which cases are missing?

**What we want from a plan:**

- **Our users' code stays as it is.** Prefer a plan that needs no change in the code that uses our packages. Changed types, defaults, output and errors count as well as changed function signatures.
- **If it has to change, be very critical.** Ask whether the change is needed at all, and for a way without it. Prefer a new optional property of the existing options object, with today's behavior as its default, to a new or changed parameter, a new function or a new default.

End with one answer: **sign off**, **sign off with changes** (list each one) or **reject** (with the reason). It counts for the text as it was reviewed: when the plan changes, review it again.

## Documentation

The documentation site in `docs/` (VitePress) is published to GitHub Pages by `.github/workflows/docs.yml`. Its API reference is generated from the source, so keep the documentation in the code:

- **Doc Comments on Every Export:** Every export of a package's `src/index.ts` must have a TSDoc comment. `npm run docs:api` (run by `docs:build`) fails when one has none.
- **Document Where Helpful:** Describe options and their defaults (`@defaultValue`), parameters (`@param name - text`), return values (`@returns`), errors (`@throws`) and usage (`@example` with a fenced code block). Refer to other exports with `{@link Name}`; the site turns these into links.
- **Package Pages Are READMEs:** `docs/packages/*.md` include each package's `README.md`, so README changes appear on the site. Guides live in `docs/guide/`; update them when behavior or examples change.
- **The Page About the Symbols** draws them with the sources of `@aixm-ts/symbols`; `docs/guide/gallery.ts` has what it shows.
- **Generated Pages:** Never edit `docs/api/`; it is rebuilt from the source.

## Code Quality: `oxlint` and `oxfmt`

Code formatting and linting are mandatory quality gates across the entire workspace, enforced by **Oxc** tooling:

- **Formatting (`oxfmt`):** All files across the root and `packages/*` must be formatted with `oxfmt`. Never manually format code in ways that conflict with `oxfmt` output.
- **Linting (`oxlint`):** All code across `packages/*` must pass `oxlint` with zero warnings and zero errors.
- **No Inline Suppressions:** Do not add `// oxlint-disable` or `// eslint-disable` comments to bypass rules. Fix the underlying code issue instead.

## Commands

Run these commands from the repository root:

```bash
# Run all tests across packages/*
npm test

# Run tests in watch mode during TDD
npm run test:watch

# Regenerate the types and parsers from the schemas
npm run generate

# Regenerate one version only
npm run generate -- aixm511

# Check that the generated modules are up to date
npm run generate:check

# Lint entire workspace with oxlint
npx oxlint

# Format entire workspace with oxfmt
npx oxfmt

# Check formatting without modifying files
npx oxfmt --check

# Type-check all packages without emitting files
npm run typecheck

# Build all packages in packages/*
npm run build

# Use the built packages in plain Node.js, as CI does in the oldest supported version
npm run smoke

# Preview the documentation site while editing
npm run docs:dev

# Rebuild the documentation site (API reference, then VitePress)
npm run docs:build

# Describe a change for the next release
npm run changeset
```

## Definition of Done (Completion Gate)

Before considering any task complete, verify that all of the following pass cleanly across `packages/*`:

1. `npm run generate:check` reports every generated module up to date.
2. `npx oxfmt --check` passes with no unformatted files.
3. `npx oxlint` passes with 0 errors and 0 warnings.
4. Type-checking (`tsc --noEmit` / `npm run typecheck`) passes with 0 type errors across all packages.
5. `npm test` passes with 100% of new and existing tests green.
6. `npm run build` succeeds cleanly for every package under `packages/*`.
7. All `README.md` files (the root `README.md` and each `packages/*/README.md`) are updated to reflect any changes to packages, public APIs, CLI options, behavior, or examples.
8. The documentation is rebuilt: `npm run docs:build` succeeds (every public export has a doc comment, and there are no dead links), and the guides in `docs/guide/` reflect any changes.
9. A change that affects a published package (its API, behavior or generated output) has a changeset: run `npm run changeset` and commit the file it writes under `.changeset/`.
