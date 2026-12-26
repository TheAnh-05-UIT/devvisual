import { createContext } from "react";
import type { SceneNode } from "./scene";
import { textWidth } from "./scene-layout";

export type Point = readonly [x: number, y: number];

type Stage = Readonly<{
  /** Milliseconds of one movement. Zero draws the result at once. */
  pace: number;
  /** Parts that the learner can ask about, in the practice mode. */
  nodes?: ReadonlyMap<string, SceneNode>;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
}>;

/** False until the drawing has been on the screen once. Nothing travels before
 * that: the first drawing shows every thing in its place. */
export const DrawnContext = createContext<Readonly<{ current: boolean }>>({
  current: false,
});

export const StageContext = createContext<Stage>({ pace: 0 });

export const pillWidth = (text: string, size = 15) =>
  textWidth(text, size) * 1.05 + 24;

export const line = (points: readonly Point[]) =>
  points.map(([x, y], index) => `${index ? "L" : "M"}${x} ${y}`).join("");

/** Cuts a line that does not fit. The panels of the lab show all of it. */
export function fitText(text: string, size: number, width: number) {
  if (textWidth(text, size) * 1.08 <= width) return text;
  const letters = [...text];
  while (
    letters.length &&
    textWidth(`${letters.join("")}…`, size) * 1.08 > width
  )
    letters.pop();
  return `${letters.join("").trimEnd()}…`;
}
