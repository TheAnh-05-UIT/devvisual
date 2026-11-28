import { spawnSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import {
  createCommandRegistry,
  executeCommand,
  type CommandRegistry,
  type DomainEvent,
  type ExecutionContext,
  type HandlerOutcome,
  type SimulationPayload,
} from "@devvisual/simulation-core";
import {
  counterRegistry,
  initialCounterState,
  type CounterState,
} from "./fixtures/reference-domain.js";

const context: ExecutionContext = {
  executionId: "fixture:5",
  occurredAt: "2026-01-02T03:04:05.006Z",
};

function run(
  commandLine: string,
  options: {
    state?: CounterState;
    registry?: CommandRegistry<CounterState>;
    context?: ExecutionContext;
  } = {},
) {
  return executeCommand({
    registry: options.registry ?? counterRegistry,
    state: options.state ?? initialCounterState,
    commandLine,
    context: options.context ?? context,
  });
}

const ok: HandlerOutcome<CounterState> = {
  status: "succeeded",
  nextState: { value: 5 },
  output: { stdout: "", stderr: "" },
  events: [],
};

function runOutcome(outcome: unknown, executionContext = context) {
  const registry = createCommandRegistry<CounterState>([
    { name: "test", handler: () => outcome as HandlerOutcome<CounterState> },
  ]);
  return run("test", { registry, context: executionContext });
}

function runEvents(events: unknown, executionContext = context) {
  return runOutcome({ ...ok, events }, executionContext);
}

function expectDiscard(
  result: ReturnType<typeof run>,
  code: string,
  executionId: string | null = context.executionId,
) {
  expect(result).toMatchObject({
    status: "failed",
    executionId,
    error: { code },
    events: [],
    stdout: "",
    stderr: "",
  });
  expect(result.nextState).toBe(initialCounterState);
}

describe("executeCommand", () => {
  it("shares frozen empty lists across execution failures", () => {
    const invalidContext = { ...context, executionId: "" };
    const failures = [
      run("get", { context: invalidContext }),
      run("'"),
      run("missing"),
      run("throw"),
      runOutcome(null),
    ];
    const events = failures[0]!.events;
    expect(Object.isFrozen(events)).toBe(true);
    for (const failure of failures) {
      expect(failure.status).toBe("failed");
      expect(failure.events).toBe(events);
      expect(failure.events).toHaveLength(0);
    }
  });

  it("reads a single context snapshot even when caller getters change", () => {
    let contextReads = 0;
    let idReads = 0;
    let timeReads = 0;
    const result = executeCommand({
      registry: counterRegistry,
      state: initialCounterState,
      commandLine: "set 8",
      get context() {
        if (++contextReads > 1) throw new Error("Repeated context access.");
        return {
          get executionId() {
            return ++idReads === 1 ? "first" : "later";
          },
          get occurredAt() {
            return ++timeReads === 1 ? context.occurredAt : "bad timestamp";
          },
        };
      },
    });
    expect(result).toMatchObject({
      status: "succeeded",
      executionId: "first",
      events: [{ id: "first:1", occurredAt: context.occurredAt }],
    });
    expect([contextReads, idReads, timeReads]).toEqual([1, 1, 1]);
  });

  it("contains throwing context accessors", () => {
    const input = {
      registry: counterRegistry,
      state: initialCounterState,
      commandLine: "set 8",
    };
    for (const contextInput of [
      {
        get context(): ExecutionContext {
          throw new Error("Private context diagnostic.");
        },
      },
      {
        context: {
          executionId: context.executionId,
          get occurredAt(): string {
            throw new Error("Private context diagnostic.");
          },
        },
      },
    ]) {
      const result = executeCommand(Object.assign(contextInput, input));
      expectDiscard(result, "invalid_context", null);
      expect(JSON.stringify(result)).not.toContain(
        "Private context diagnostic.",
      );
    }
  });

  it("contains a throwing registry resolution", () => {
    const registry: CommandRegistry<CounterState> = {
      names: () => [],
      resolve() {
        throw new Error("Private registry diagnostic.");
      },
    };
    const result = run("get", { registry });
    expectDiscard(result, "internal_error");
    expect(JSON.stringify(result)).not.toContain(
      "Private registry diagnostic.",
    );
  });

  it("rejects promises and malformed thenables without reading their then property", () => {
    const readThen = vi.fn(() => {
      throw new Error("Unexpected then access.");
    });
    for (const outcome of [Promise.resolve(ok), { ...ok }]) {
      Object.defineProperty(outcome, "then", { get: readThen });
      expectDiscard(runOutcome(outcome), "invalid_handler_result");
    }
    expect(readThen).not.toHaveBeenCalled();
  });

  it("contains a rejected promise without an unhandled rejection", () => {
    const child = spawnSync(
      process.execPath,
      [
        "--unhandled-rejections=strict",
        "--input-type=module",
        "--eval",
        [
          'import assert from "node:assert/strict";',
          'import { createCommandRegistry, executeCommand } from "@devvisual/simulation-core";',
          "const registry = createCommandRegistry([",
          '  { name: "async", handler: async () => { throw new Error("Private rejection."); } },',
          '  { name: "bare", handler: () => Object.setPrototypeOf(Promise.reject(new Error("Private bare rejection.")), null) },',
          "]);",
          "const state = Object.freeze({ value: 0 });",
          'const context = { executionId: "probe", occurredAt: "2026-01-02T03:04:05.006Z" };',
          'for (const commandLine of ["async", "bare"]) {',
          "  const result = executeCommand({ registry, state, commandLine, context });",
          '  assert.equal(result.error?.code, "invalid_handler_result");',
          "  assert.equal(result.nextState, state);",
          "}",
        ].join("\n"),
      ],
      {
        cwd: new URL("../", import.meta.url),
        encoding: "utf8",
        timeout: 10_000,
      },
    );
    expect(child.error).toBeUndefined();
    expect(child.status, child.stderr).toBe(0);
  });

  it("publishes state changes and allows a read to reuse the snapshot", () => {
    const write = run("set '8'");
    expect(write).toEqual({
      status: "succeeded",
      executionId: context.executionId,
      nextState: { value: 8 },
      events: [
        {
          id: "fixture:5:1",
          sequence: 1,
          occurredAt: context.occurredAt,
          type: "fixture.counter.set",
          payload: { value: 8 },
        },
      ],
      stdout: "",
      stderr: "",
    });
    expect(write.nextState).not.toBe(initialCounterState);
    expect(initialCounterState).toEqual({ value: 0 });
    const read = run("get", { state: write.nextState });
    expect(read).toMatchObject({
      status: "succeeded",
      stdout: "8",
      stderr: "",
      events: [],
    });
    expect(read.nextState).toBe(write.nextState);
  });

  it("distinguishes parse, lookup, and domain validation failures", () => {
    expectDiscard(run("set '"), "unmatched_quote");
    expectDiscard(run("constructor"), "unknown_command");
    expectDiscard(run("unregistered"), "unknown_command");
    expectDiscard(run("set -- -7"), "counter.invalid_value");
    expectDiscard(run("get extra"), "counter.invalid_arguments");
  });

  it("keeps declared partial effects, event order and output", () => {
    const result = run("partial");
    expect(result).toMatchObject({
      status: "failed",
      error: { code: "counter.second_step_rejected" },
      nextState: { value: 1 },
      stdout: "First step applied.",
      stderr: "Second step rejected.",
    });
    expect(
      result.events.map(({ id, sequence, type }) => [id, sequence, type]),
    ).toEqual([
      ["fixture:5:1", 1, "fixture.counter.incremented"],
      ["fixture:5:2", 2, "fixture.counter.rejected"],
    ]);
    expect(initialCounterState.value).toBe(0);
  });

  it("sanitizes throws and invalid outcomes as different failures", () => {
    const thrown = run("throw");
    expectDiscard(thrown, "internal_error");
    expect(JSON.stringify(thrown)).not.toContain("Private fixture diagnostic");
    const registry = createCommandRegistry<CounterState>([
      {
        name: "mutate",
        handler: ({ state }) => {
          Object.assign(state, { value: 9 });
          return ok;
        },
      },
    ]);
    expectDiscard(run("mutate", { registry }), "internal_error");
    expect(initialCounterState.value).toBe(0);
    for (const outcome of [
      null,
      Promise.resolve(ok),
      { ...ok, status: "bad" },
      { status: "succeeded", output: ok.output, events: [] },
      { ...ok, output: { stdout: 1, stderr: "" } },
    ]) {
      expectDiscard(runOutcome(outcome), "invalid_handler_result");
    }
  });

  it("validates context before parsing or dispatch and bounds its identity", () => {
    const handler = vi.fn(() => ok);
    const registry = createCommandRegistry([{ name: "test", handler }]);
    for (const invalid of [
      { ...context, executionId: "" },
      { ...context, executionId: "😀".repeat(129) },
      { ...context, executionId: "x\u0085" },
      { ...context, occurredAt: "2026-02-30T00:00:00.000Z" },
      { ...context, occurredAt: "2026-01-02T03:04:05+00:00" },
      { ...context, occurredAt: "not-a-time" },
    ]) {
      expectDiscard(
        run("'", { context: invalid, registry }),
        "invalid_context",
        null,
      );
      expectDiscard(
        run("test", { context: invalid, registry }),
        "invalid_context",
        null,
      );
    }
    expect(handler).not.toHaveBeenCalled();
    const executionId = "😀".repeat(128);
    expect(
      run("test", { registry, context: { ...context, executionId } }),
    ).toMatchObject({
      status: "succeeded",
      executionId,
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("re-executes a counter history with identical results and final state", () => {
    const history = [
      "get",
      "set 4",
      "partial",
      "set bad",
      "missing",
      "throw",
      "get",
    ];
    function replay() {
      let state: CounterState = Object.freeze({ value: 0 });
      const results = history.map((commandLine, index) => {
        const result = run(commandLine, {
          state,
          context: { ...context, executionId: "replay:" + index },
        });
        state = result.nextState;
        return result;
      });
      return { results, state };
    }
    const first = replay();
    expect(replay()).toEqual(first);
    expect(first.results.map(({ status }) => status)).toEqual([
      "succeeded",
      "succeeded",
      "failed",
      "failed",
      "failed",
      "failed",
      "succeeded",
    ]);
    expect(first.state).toEqual({ value: 5 });
    expect(first.results.at(-1)?.stdout).toBe("5");
  });
});

describe("event and result bounds", () => {
  const event: DomainEvent = { type: "fixture.test.recorded", payload: {} };

  it("copies JSON payloads, allows shared subtrees and preserves own keys", () => {
    const shared = { values: [false, null, 1e20, "ő漢😀\n", { ok: true }] };
    const payload = { first: shared, second: shared, ["__proto__"]: "data" };
    const result = runEvents([{ ...event, payload }]);
    expect(result.status).toBe("succeeded");
    const events = result.events;
    expect(JSON.parse(JSON.stringify(events))).toEqual(events);
    expect(events[0]?.payload).toEqual(payload);
    shared.values.push("later");
    expect(events[0]?.payload).not.toEqual(payload);
    expect(Object.isFrozen(events[0]?.payload)).toBe(true);
  });

  it("rejects invalid JSON without calling getters, hooks, or inherited properties", () => {
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    const getter = vi.fn(() => "unexpected getter");
    const toJSON = vi.fn(() => "unexpected hook");
    const accessor = Object.defineProperty({}, "value", {
      enumerable: true,
      get: getter,
    });
    const lazyArray = Object.defineProperty([1], 0, { get: getter });
    const sparse = new Array(1);
    const invalidPayloads = [
      cycle,
      [],
      { value: Infinity },
      { value: NaN },
      { value: 1n },
      { value: undefined },
      { value: Symbol("payload") },
      { value: new Map() },
      { value: sparse },
      { value: lazyArray },
      { value: Object.assign([1], { extra: true }) },
      accessor,
      { toJSON },
      { [Symbol("key")]: true },
      Object.create({ value: true }),
    ];
    for (const payload of invalidPayloads) {
      expectDiscard(
        runEvents([{ ...event, payload }]),
        "invalid_handler_result",
      );
    }
    expectDiscard(
      runEvents([{ ...event, type: "not-an-event" }]),
      "invalid_handler_result",
    );
    expect(getter).not.toHaveBeenCalled();
    expect(toJSON).not.toHaveBeenCalled();
  });

  it("enforces inclusive payload depth and event count", () => {
    function nested(depth: number): SimulationPayload {
      let payload: SimulationPayload = {};
      for (let level = 1; level < depth; level += 1)
        payload = { child: payload };
      return payload;
    }
    expect(runEvents([{ ...event, payload: nested(32) }]).status).toBe(
      "succeeded",
    );
    expectDiscard(
      runEvents([{ ...event, payload: nested(33) }]),
      "resource_limit_exceeded",
    );
    expect(
      runEvents(Array.from({ length: 128 }, () => event)).events.at(-1)
        ?.sequence,
    ).toBe(128);
    expectDiscard(
      runEvents(Array.from({ length: 129 }, () => event)),
      "resource_limit_exceeded",
    );
  });

  it("counts exact UTF-8 JSON bytes across metadata, keys, escaping and events", () => {
    const unicodeContext = { ...context, executionId: 'fixture:"😀' };
    const payload = {
      ['"\uffff']: [false, -1e-20, '\t\0\\"\ud800\u007f😀漢ő'],
      filler: "",
    };
    function runDrafts() {
      return runEvents(
        [
          { ...event, payload },
          { ...event, type: "fixture.test.second" },
        ],
        unicodeContext,
      );
    }
    const bytes = (events: readonly unknown[]) =>
      Buffer.byteLength(JSON.stringify(events), "utf8");
    const initial = runDrafts();
    expect(initial.status).toBe("succeeded");
    payload.filler = "a".repeat(262_144 - bytes(initial.events));
    const boundary = runDrafts();
    expect(boundary.status).toBe("succeeded");
    expect(bytes(boundary.events)).toBe(262_144);
    payload.filler += "a";
    expectDiscard(
      runDrafts(),
      "resource_limit_exceeded",
      unicodeContext.executionId,
    );
  });

  it("enforces inclusive combined output and diagnostic bounds by code point", () => {
    const output = { stdout: "😀".repeat(16_383), stderr: "x" };
    expect(runOutcome({ ...ok, output }).status).toBe("succeeded");
    expectDiscard(
      runOutcome({ ...ok, output: { ...output, stderr: "xy" } }),
      "resource_limit_exceeded",
    );
    const failure = {
      ...ok,
      status: "failed",
      code: "counter.rejected",
      message: "😀".repeat(1024),
    };
    expect(runOutcome(failure)).toMatchObject({
      error: { message: failure.message },
    });
    expectDiscard(
      runOutcome({ ...failure, message: failure.message + "😀" }),
      "resource_limit_exceeded",
    );
    expectDiscard(
      runOutcome({ ...failure, code: "e".repeat(1025) }),
      "resource_limit_exceeded",
    );
  });
});
