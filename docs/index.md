---
layout: home

hero:
  name: aixm-ts
  text: Typed AIXM for TypeScript
  tagline: Types generated from the AIXM schemas, a parser and builder, and GeoJSON. Work in progress.
  actions:
    - theme: brand
      text: Introduction
      link: /guide/introduction
    - theme: alt
      text: AIXM versions
      link: /guide/versions
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/aixm-ts

features:
  - title: Parse and build
    details: Will read aeronautical data into typed objects, and write it back.
    link: /packages/parser
    linkText: "@aixm-ts/parser"
  - title: GeoJSON
    details: Will convert a parsed document for web maps.
    link: /packages/geojson
    linkText: "@aixm-ts/geojson"
  - title: AIXM 5.1.1
    details: Will have the types of AIXM 5.1.1, with the events of digital NOTAMs.
    link: /packages/aixm511
    linkText: "@aixm-ts/aixm511"
---
