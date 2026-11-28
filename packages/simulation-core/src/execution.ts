import { parseCommand } from "./command-parser.js";
import type {
  CommandHandler,
  CommandRegistry,
  ExecutionContext,
} from "./command-registry.js";
import type { SimulationEvent } from "./contracts.js";
import {
  buildEvents,
  INVALID_RESULT,
  LIMIT_EXCEEDED,
  ownData,
} from "./event-data.js";

type CommandError = Readonly<{ code: string; message: string }>;
const EMPTY_EVENTS: readonly SimulationEvent[] = Object.freeze([]);

export type CommandExecutionResult<TState> = Readonly<{
  executionId: string | null;
  nextState: TState;
  events: readonly SimulationEvent[];
  stdout: string;
  stderr: string;
}> &
  (
    | Readonly<{ status: "succeeded" }>
    | Readonly<{ status: "failed"; error: CommandError }>
  );

function withinCodePointLimit(limit: number, ...values: string[]): boolean {
  for (const value of values) {
    for (let index = 0; index < value.length; ) {
      limit -= 1;
      if (limit < 0) return false;
      index += value.codePointAt(index)! > 0xffff ? 2 : 1;
    }
  }
  return true;
}

function containsControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code < 32 || (code >= 127 && code <= 159)) return true;
  }
  return false;
}

function validateContext(
  input: ExecutionContext,
): ExecutionContext | undefined {
  const { executionId, occurredAt } = input;
  if (
    typeof executionId !== "string" ||
    !executionId ||
    !withinCodePointLimit(128, executionId) ||
    containsControlCharacters(executionId) ||
    typeof occurredAt !== "string" ||
    occurredAt.length !== 24 ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(occurredAt)
  ) {
    return undefined;
  }
  const time = new Date(occurredAt);
  if (!Number.isFinite(time.getTime()) || time.toISOString() !== occurredAt) {
    return undefined;
  }
  return Object.freeze({ executionId, occurredAt });
}

export function executeCommand<TState>(
  input: Readonly<{
    registry: CommandRegistry<TState>;
    state: Readonly<TState>;
    commandLine: string;
    context: ExecutionContext;
  }>,
): CommandExecutionResult<TState> {
  const { state, commandLine } = input;
  let context: ExecutionContext | undefined;
  function fail(code: string, message: string): CommandExecutionResult<TState> {
    return {
      status: "failed",
      executionId: context?.executionId ?? null,
      nextState: state as TState,
      events: EMPTY_EVENTS,
      stdout: "",
      stderr: "",
      error: { code, message },
    };
  }

  try {
    context = validateContext(input.context);
  } catch {
    return fail("invalid_context", "Invalid execution context.");
  }
  if (!context) return fail("invalid_context", "Invalid execution context.");
  const parsed = parseCommand(commandLine);
  if (!parsed.ok) return fail(parsed.code, parsed.message);
  let handler: CommandHandler<TState> | undefined;
  try {
    handler = input.registry.resolve(parsed.command.name);
  } catch {
    return fail("internal_error", "Command lookup failed unexpectedly.");
  }
  if (!handler) return fail("unknown_command", "Command is not registered.");

  let outcome: unknown;
  try {
    outcome = handler({ args: parsed.command.args, state, context });
  } catch {
    return fail("internal_error", "Command handler failed unexpectedly.");
  }

  try {
    if (typeof outcome === "object" && outcome !== null && "then" in outcome) {
      throw INVALID_RESULT;
    }
    const status = ownData(outcome, "status");
    if (status !== "succeeded" && status !== "failed") throw INVALID_RESULT;
    const nextState = ownData(outcome, "nextState") as TState;
    const output = ownData(outcome, "output");
    const stdout = ownData(output, "stdout");
    const stderr = ownData(output, "stderr");
    if (typeof stdout !== "string" || typeof stderr !== "string")
      throw INVALID_RESULT;
    if (!withinCodePointLimit(16_384, stdout, stderr)) throw LIMIT_EXCEEDED;

    let error: CommandError | undefined;
    if (status === "failed") {
      const code = ownData(outcome, "code");
      const message = ownData(outcome, "message");
      if (
        typeof code !== "string" ||
        !code ||
        typeof message !== "string" ||
        !message
      ) {
        throw INVALID_RESULT;
      }
      if (
        !withinCodePointLimit(1024, code) ||
        !withinCodePointLimit(1024, message)
      ) {
        throw LIMIT_EXCEEDED;
      }
      error = { code, message };
    }
    const events = buildEvents(ownData(outcome, "events"), context);
    const result = {
      executionId: context.executionId,
      nextState,
      events,
      stdout,
      stderr,
    };
    return error
      ? { ...result, status: "failed", error }
      : { ...result, status: "succeeded" };
  } catch (error) {
    if (error === LIMIT_EXCEEDED) {
      return fail(
        "resource_limit_exceeded",
        "Command result exceeds a resource limit.",
      );
    }
    if (typeof outcome === "object" && outcome !== null) {
      try {
        // Observe native rejections without reading the outcome's then property.
        void Promise.prototype.then.call(outcome, undefined, () => undefined);
      } catch {
        // Ordinary invalid objects are not native promises.
      }
    }
    return fail(
      "invalid_handler_result",
      "Command handler returned an invalid result.",
    );
  }
}
