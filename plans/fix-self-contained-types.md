# fix: the published types import a package consumers do not have (#105)

## Problem
`BeatType` was derived from `supportedBeatTypes` of `mulmocast/browser`, and the emitted declaration
kept the import. `mulmocast` is bundled and only a devDependency, so for a consumer the type was `any`.

## Fix
- Write the union out. `BEAT_TYPES` and `NEW_BEAT` make the compiler compare it with
  `supportedBeatTypes` in both directions.
- `build:lib` ends with `check:lib-types`: TypeScript checks a small consumer against the built
  library in a staged project that holds only the published files and the declared packages. CI and
  a publish both run it.

## Left out
Demo-only files in the tarball, and declarations no public type reaches.
