---
"@aixm-ts/parser": patch
---

Reports and paths that are easier to use. What is read and written, the types, and which files are accepted stay the same.

- **An unknown extension is no longer reported as an error.** With `errors: "report"`, an extension of a country or a vendor in a time slice of AIXM 5.1.1 or 5.1 was `invalid`, with the path of the `aixm:extension` around it. It is `unknownElement` now, with its own path, as without that option. In the airways of the FAA that was so for every time slice with an extension.
- **The index in a path counts the elements with the same name,** where elements of several names can be mixed, such as the segments of a curve. The second `gml:GeodesicString`, with a `gml:LineStringSegment` before it, is now `segments/GeodesicString[1]`, and was `segments/GeodesicString[2]`.
