import type { CommandExecutionResult } from "@devvisual/simulation-core";
import { useState } from "react";
import type { RecordedRun } from "./LessonWorkspace";

type Attempt<State> = Readonly<{
  runs: readonly RecordedRun<State>[];
  completed: number;
}>;

const EMPTY_RUNS = Object.freeze([]);

export function useGuidedAttempt<State>(
  key: string,
  advance: (
    completed: number,
    command: string,
    result: CommandExecutionResult<State>,
    before: State,
  ) => number,
) {
  const [attempts, setAttempts] = useState<
    Partial<Record<string, Attempt<State>>>
  >({});
  const attempt = attempts[key];

  function onRunsChange(runs: readonly RecordedRun<State>[], command?: string) {
    setAttempts((history) => {
      const last = runs.at(-1);
      return {
        ...history,
        [key]: {
          runs,
          completed:
            command !== undefined && last
              ? advance(
                  history[key]?.completed ?? 0,
                  command,
                  last.result,
                  last.before,
                )
              : 0,
        },
      };
    });
  }

  return {
    runs: attempt?.runs ?? EMPTY_RUNS,
    completed: attempt?.completed ?? 0,
    onRunsChange,
  };
}
