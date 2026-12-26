import type {
  CommandExecutionResult,
  SimulationEvent,
} from "@devvisual/simulation-core";
import type { ComponentType } from "react";
import type { CourseSource, GuideDefinition } from "../learning/course-lessons";
import type { Scene } from "./scene";
import type { Story } from "./story";

/** Everything a scene may depend on at the selected step. */
export type Moment<State> = Readonly<{
  state: State;
  before: State;
  event?: SimulationEvent;
  /** Set on the frame of a command that changed no state. */
  run?: Readonly<{
    command: string;
    result: CommandExecutionResult<State>;
  }>;
}>;

export type LabQuiz = Readonly<{
  question: string;
  options: readonly string[];
  correct: number;
  explanation: string;
}>;

export type LabLesson = Readonly<{
  problem: string;
  observe: string;
  steps: readonly string[];
  explanation: string;
  limits: readonly string[];
  sources: readonly CourseSource[];
  quiz: LabQuiz;
}>;

export type SetupProps = Readonly<{
  labId: string;
  /** Text that produced the current session, if it came from an input. */
  source?: string;
  /** Commands of the session, or null when it is too long to replay. */
  commands: readonly string[] | null;
  /** Starts a new session from this text and runs the commands in order. */
  load: (source: string, commands?: readonly string[]) => void;
}>;

export type Lab<State> = Readonly<{
  id: string;
  title: string;
  topic: string;
  description: string;
  examples: readonly string[];
  lesson: LabLesson;
  initialState: State;
  execute: (
    state: State,
    command: string,
    number: number,
  ) => CommandExecutionResult<State>;
  project: (
    state: State,
    event: SimulationEvent,
  ) => Readonly<{ state: State; caption: string }>;
  summarize: (state: State) => string;
  scene: (moment: Moment<State>) => Scene;
  /** The guided telling of the lab, with its picture. */
  story?: Story<State>;
  StateView: ComponentType<{ state: State }>;
  /** Builds the initial state from text. Null when the text has errors. */
  fromSource?: (source: string) => State | null;
  /** Optional input surface, such as a configuration editor. */
  Setup?: ComponentType<SetupProps>;
  /** Returns the number of completed guide steps after a command. */
  advanceGuide?: (
    guide: GuideDefinition,
    completed: number,
    command: string,
    result: CommandExecutionResult<State>,
    before: State,
  ) => number;
}>;

/** The frame stores and returns tool state without looking inside it. */
declare const labState: unique symbol;
export type LabState = { readonly [labState]: true };
export type RegisteredLab = Lab<LabState>;

export type ToolModule = Readonly<{
  id: string;
  /** Heading of the tool in the list of labs. */
  title: string;
  /** Position of the tool in the lesson list. */
  order: number;
  labs: readonly RegisteredLab[];
}>;

export function defineLab<State>(lab: Lab<State>): RegisteredLab {
  return lab as unknown as RegisteredLab;
}

export function defineTool(tool: ToolModule): ToolModule {
  return tool;
}
