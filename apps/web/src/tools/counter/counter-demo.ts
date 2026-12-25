import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type HandlerOutcome,
  type SimulationEvent,
} from "@devvisual/simulation-core";

type CounterState = Readonly<{ value: number }>;
type CounterStep = Readonly<{ amount: number; value: number }>;

const INCREMENT_EVENT = "counter.incremented";

function fail(
  state: CounterState,
  code: string,
  message: string,
): HandlerOutcome<CounterState> {
  return {
    status: "failed",
    code,
    message,
    nextState: state,
    events: [],
    output: { stdout: "", stderr: "" },
  };
}

const add: CommandHandler<CounterState> = ({ args, state }) => {
  if (
    args.length < 1 ||
    args.length > 5 ||
    args.some((arg) => !/^[1-9]$/u.test(arg))
  ) {
    return fail(
      state,
      "counter.invalid_arguments",
      "Mỗi số phải từ 1 đến 9. Nhập từ một đến năm số, ví dụ: add 2 3.",
    );
  }

  let value = state.value;
  const events = args.map((arg) => {
    const amount = Number(arg);
    value += amount;
    return { type: INCREMENT_EVENT, payload: { amount, value } };
  });

  if (value > 99) {
    return fail(
      state,
      "counter.limit",
      "Giá trị tối đa là 99. Hãy thử các số nhỏ hơn hoặc bắt đầu lại bài học.",
    );
  }

  return {
    status: "succeeded",
    nextState: { value },
    events,
    output: { stdout: `Đã cập nhật: ${value}`, stderr: "" },
  };
};

const show: CommandHandler<CounterState> = ({ args, state }) =>
  args.length
    ? fail(state, "counter.invalid_arguments", "Nhập show mà không kèm đối số.")
    : {
        status: "succeeded",
        nextState: state,
        events: [],
        output: { stdout: `Giá trị: ${state.value}`, stderr: "" },
      };

const registry = createCommandRegistry([
  { name: "add", handler: add },
  { name: "show", handler: show },
]);

export function runCounterCommand(
  value: number,
  commandLine: string,
  executionNumber: number,
) {
  return executeCommand({
    registry,
    state: { value },
    commandLine,
    context: {
      executionId: `counter-${executionNumber}`,
      occurredAt: "2000-01-01T00:00:00.000Z",
    },
  });
}

export function readCounterStep(event: SimulationEvent): CounterStep | null {
  const { amount, value } = event.payload;
  return event.type === INCREMENT_EVENT &&
    typeof amount === "number" &&
    typeof value === "number"
    ? { amount, value }
    : null;
}
