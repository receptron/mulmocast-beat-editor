import { makeBeat, type BeatType } from "@mulmocast/beat-editor";

export const known: BeatType = "chart";
export const beat = makeBeat("slide");

// @ts-expect-error BeatType is a closed union, not any or string
export const unknownType: BeatType = "no-such-beat";
// @ts-expect-error and so is what makeBeat accepts
export const unknownBeat = makeBeat("no-such-beat");
