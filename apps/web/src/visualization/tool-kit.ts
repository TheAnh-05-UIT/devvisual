import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type CommandExecutionResult,
  type DomainEvent,
  type HandlerOutcome,
  type SimulationPayload,
} from "@devvisual/simulation-core";

// Small helpers shared by the tools, so that each one only holds its own rules.

export type Apply<State> = (state: State, event: DomainEvent) => State;

export const event = (
  type: string,
  payload: SimulationPayload = {},
): DomainEvent => ({ type, payload });

/** Collects events and folds them at once, so later rules see the new state. */
export function recorder<State>(start: State, apply: Apply<State>) {
  let state = start;
  const events: DomainEvent[] = [];
  return {
    get state() {
      return state;
    },
    emit(type: string, payload: SimulationPayload = {}) {
      const next = event(type, payload);
      events.push(next);
      state = apply(state, next);
    },
    done: (stdout = ""): HandlerOutcome<State> => ({
      status: "succeeded",
      nextState: state,
      events,
      output: { stdout, stderr: "" },
    }),
    /** The message explains. The stdout is what the real command printed. */
    fail: (
      code: string,
      message: string,
      stdout = "",
    ): HandlerOutcome<State> => ({
      status: "failed",
      code,
      message,
      nextState: state,
      events,
      output: { stdout, stderr: "" },
    }),
  };
}

export function createRunner<State>(
  id: string,
  handlers: Readonly<Record<string, CommandHandler<State>>>,
) {
  const registry = createCommandRegistry(
    Object.entries(handlers).map(([name, handler]) => ({ name, handler })),
  );
  return (
    state: State,
    commandLine: string,
    number: number,
  ): CommandExecutionResult<State> =>
    executeCommand({
      registry,
      state,
      commandLine,
      context: {
        executionId: `${id}-${number}`,
        occurredAt: "2000-01-01T00:00:00.000Z",
      },
    });
}

/** Aligns columns the way command-line tools print them. */
export function columns(rows: readonly (readonly string[])[]): string {
  const widths = rows[0]?.map((_, index) =>
    Math.max(...rows.map((row) => row[index]?.length ?? 0)),
  );
  return rows
    .map((row) =>
      row
        .map((cell, index) => cell.padEnd(widths?.[index] ?? 0))
        .join("  ")
        .trimEnd(),
    )
    .join("\n");
}
