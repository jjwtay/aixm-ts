---
layout: home

hero:
  name: aixm-ts
  text: Typed AIXM for TypeScript
  tagline: Types generated from the AIXM schemas, a parser and builder, GeoJSON, and chart symbols. Work in progress.
  image:
    src: /logo.svg
    alt: A runway between the legs of a letter A, shaped like a delta-wing aircraft
  actions:
    - theme: brand
      text: Introduction
      link: /guide/introduction
    - theme: alt
      text: See the symbols
      link: /guide/symbols
    - theme: alt
      text: AIXM versions
      link: /guide/versions
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/aixm-ts

features:
  - title: Parse and build
    details: Reads AIXM 5.2, 5.1.1 and 5.1 into typed objects, and writes it back.
    link: /packages/parser
    linkText: "@aixm-ts/parser"
  - title: GeoJSON
    details: Converts a parsed message for web maps, with its arcs and circles.
    link: /packages/geojson
    linkText: "@aixm-ts/geojson"
  - title: Chart symbols
    details: Draws features as aeronautical charts do, as SVG or on a canvas.
    link: /packages/symbols
    linkText: "@aixm-ts/symbols"
  - title: AIXM 5.1.1
    details: Types for AIXM 5.1.1, with the events of digital NOTAMs.
    link: /packages/aixm511
    linkText: "@aixm-ts/aixm511"
  - title: AIXM 5.2
    details: Types for AIXM 5.2.
    link: /packages/aixm52
    linkText: "@aixm-ts/aixm52"
---
