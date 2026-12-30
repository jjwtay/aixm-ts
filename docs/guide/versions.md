# AIXM versions

| Version    | Namespace                           | State                                                                     |
| ---------- | ----------------------------------- | ------------------------------------------------------------------------- |
| AIXM 5.1.1 | `http://www.aixm.aero/schema/5.1.1` | Types and parser, in [`@aixm-ts/aixm511`](/packages/aixm511)              |
| AIXM 5.2   | `http://www.aixm.aero/schema/5.2`   | Types and parser, in [`@aixm-ts/aixm52`](/packages/aixm52), without Event |

AIXM 5.1 (`http://www.aixm.aero/schema/5.1`) is read into the types of
5.1.1: see [AIXM 5.1](/packages/parser#aixm-5-1). It is not written. The AIXM files of the
FAA are of this version, in a message of their own: see
[the files of the FAA](/packages/parser#the-files-of-the-faa).

`detectAixmVersion` of [`@aixm-ts/parser`](/packages/parser) tells the version of a message.
