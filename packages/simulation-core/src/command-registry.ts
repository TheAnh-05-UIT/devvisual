import { isCommandName } from "./command-parser.js";
import type { SimulationPayload } from "./contracts.js";

export type ExecutionContext = Readonly<{
  executionId: string;
  occurredAt: string;
}>;

export type DomainEvent = Readonly<{
  type: string;
  payload: SimulationPayload;
}>;
export type CommandOutput = Readonly<{ stdout: string; stderr: string }>;

type CommandTransition<TState> = Readonly<{
  nextState: TState;
  events: readonly DomainEvent[];
  output: CommandOutput;
}>;

export type HandlerOutcome<TState> = CommandTransition<TState> &
  (
    | Readonly<{ status: "succeeded" }>
    | Readonly<{ status: "failed"; code: string; message: string }>
  );

export type CommandHandler<TState> = (
  input: Readonly<{
    args: readonly string[];
    state: Readonly<TState>;
    context: ExecutionContext;
  }>,
) => HandlerOutcome<TState>;

export type CommandDefinition<TState> = Readonly<{
  name: string;
  handler: CommandHandler<TState>;
}>;

export type CommandRegistry<TState> = Readonly<{
  names(): readonly string[];
  resolve(name: string): CommandHandler<TState> | undefined;
}>;

export function createCommandRegistry<TState>(
  definitions: readonly CommandDefinition<TState>[],
): CommandRegistry<TState> {
  const handlers = new Map<string, CommandHandler<TState>>();
  for (const { name, handler } of definitions) {
    if (
      typeof name !== "string" ||
      !isCommandName(name) ||
      name === "constructor" ||
      name === "prototype" ||
      typeof handler !== "function"
    ) {
      throw new TypeError("Invalid command definition.");
    }
    if (handlers.has(name)) throw new TypeError("Duplicate command name.");
    handlers.set(name, handler);
  }

  const names = Object.freeze([...handlers.keys()].sort());
  return Object.freeze({
    names: () => names,
    resolve: (name: string) => handlers.get(name),
  });
}
