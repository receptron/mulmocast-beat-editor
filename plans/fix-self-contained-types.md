# fix: the published types import a package consumers do not have (#105)

## Problem
`BeatType` was derived from `supportedBeatTypes` of `mulmocast/browser`, and the emitted declaration
kept the import. `mulmocast` is bundled and only a devDependency, so for a consumer the type was `any`.

## Fix
- Write the union out. `BEAT_TYPES` and `NEW_BEAT` make the compiler compare it with
  `supportedBeatTypes` in both directions.
- `check:lib-types` follows the declarations from the public entry and fails on a package that is
  neither a dependency nor a peer. It runs in CI and before a publish.

## Left out
Demo-only files in the tarball, and declarations no public type reaches.
