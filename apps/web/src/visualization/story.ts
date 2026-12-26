import type { ComponentType } from "react";
import type { Moment } from "./tool-module";

// A story is a chain of commands that run through the simulator of the lab.
// It names the events to stop at. The picture is drawn from the state there.

/** Background of the drawing, one for each family of topics. */
export type Hue = "sky" | "mint" | "aqua" | "lilac" | "lime" | "peach";

/** A line on show. A plain text is a command that people type. */
export type ShownLine =
  | string
  | Readonly<{ source: "Trong file" | "Trên GitHub"; text: string }>;

/** A line that people write in a file, such as a setting or a DNS record. */
export const inFile = (text: string): ShownLine => ({
  source: "Trong file",
  text,
});

export type StoryStep = Readonly<{
  /** Event to stop at, as `type` or `type#2` for the second one from here.
   * Without it, the step plays every event that is left. */
  to?: string;
  say: string;
  /** Milliseconds that things take to move in this step. */
  pace?: number;
}>;

export type StoryBeat = Readonly<{
  /** Commands of this beat. Empty when it plays on from the last one. */
  run?: readonly string[];
  steps: readonly StoryStep[];
}> &
  (
    | Readonly<{ button: string; ask?: undefined }>
    | Readonly<{
        ask: string;
        options: readonly string[];
        correct: number;
        button?: undefined;
      }>
  );

export type StoryScene = Readonly<{
  name: string;
  /** Commands that prepare the scene, starting from the initial state.
   * Without it, the scene goes on where the previous one ended. */
  setup?: readonly string[];
  say: string;
  /** Line shown when the scene opens. */
  shown?: ShownLine;
  beats: readonly StoryBeat[];
  /** Label of the button that leads to the next scene. */
  next?: string;
}>;

export type PictureProps<State> = Readonly<{
  moment: Moment<State>;
  narrow: boolean;
}>;

type Size = readonly [width: number, height: number];

export type Story<State> = Readonly<{
  question: string;
  /** One sentence for lists. */
  teaser: string;
  hue: Hue;
  scenes: readonly StoryScene[];
  /** Commands that exist only in the lab, and what they stand for.
   * An empty text hides a command that has no real counterpart. */
  real?: Readonly<Record<string, ShownLine>>;
  size: Readonly<{ wide: Size; tall: Size }>;
  Picture: ComponentType<PictureProps<State>>;
  /** False when practice reached a state that the picture cannot hold. */
  fits?: (state: State) => boolean;
  /** The picture of the story in lists: a part of the wide drawing. */
  cover: Readonly<{
    scene: number;
    /** Index in the frames of the scene. Negative counts from the end. */
    frame: number;
    crop: readonly [x: number, y: number, width: number, height: number];
  }>;
}>;
