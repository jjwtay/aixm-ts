---
"@aixm-ts/parser": minor
"@aixm-ts/symbols": minor
---

`parseAixmStream` reads a message in pieces while it is loading, so that a page or a worker can do something else in between. Each piece is a small document with the next members. `edgePath` has the new option `within`, which leaves out what is outside of a tile: at a large scale that takes much less time, and the edges of two tiles still meet.
