import {
  createCommandRegistry,
  type CommandHandler,
  type HandlerOutcome,
} from "@devvisual/simulation-core";

export type CounterState = Readonly<{ value: number }>;
export const initialCounterState: CounterState = Object.freeze({ value: 0 });
const noOutput = { stdout: "", stderr: "" };

const set: CommandHandler<CounterState> = ({ args, state }) => {
  const value = Number(args[0]);
  if (
    args.length !== 1 ||
    !/^-?\d+$/u.test(args[0]!) ||
    !Number.isSafeInteger(value)
  ) {
    return {
      status: "failed",
      code: "counter.invalid_value",
      message: "Expected one safe integer.",
      nextState: state,
      events: [],
      output: noOutput,
    };
  }
  const nextState = Object.freeze({ value });
  return {
    status: "succeeded",
    nextState,
    events: [{ type: "fixture.counter.set", payload: { value } }],
    output: noOutput,
  };
};

const get: CommandHandler<CounterState> = ({ args, state }) => {
  if (args.length !== 0) {
    return {
      status: "failed",
      code: "counter.invalid_arguments",
      message: "Expected no arguments.",
      nextState: state,
      events: [],
      output: noOutput,
    };
  }
  return {
    status: "succeeded",
    nextState: state,
    events: [],
    output: { stdout: String(state.value), stderr: "" },
  };
};

export const counterRegistry = createCommandRegistry<CounterState>([
  { name: "get", handler: get },
  { name: "set", handler: set },
  {
    name: "partial",
    handler: ({ state }): HandlerOutcome<CounterState> => {
      const nextState = Object.freeze({ value: state.value + 1 });
      return {
        status: "failed",
        code: "counter.second_step_rejected",
        message: "Second step rejected.",
        nextState,
        events: [
          {
            type: "fixture.counter.incremented",
            payload: { value: nextState.value },
          },
          { type: "fixture.counter.rejected", payload: { step: 2 } },
        ],
        output: {
          stdout: "First step applied.",
          stderr: "Second step rejected.",
        },
      };
    },
  },
  {
    name: "throw",
    handler: () => {
      throw new Error("Private fixture diagnostic.");
    },
  },
]);
