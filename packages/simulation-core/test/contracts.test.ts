import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  ExecutionResult,
  SimulationEvent,
  SimulationValue,
  Simulator,
} from "@devvisual/simulation-core";

type FixtureState = Readonly<{
  value: number;
  nextSequence: number;
  occurredAt: string;
}>;

const initialState: FixtureState = Object.freeze({
  value: 0,
  nextSequence: 1,
  occurredAt: "2026-01-01T00:00:00.000Z",
});

const simulator: Simulator<"apply" | "fail", FixtureState> = {
  execute(command, state) {
    const event: SimulationEvent = {
      id: `event-${state.nextSequence}`,
      type: "fixture.change.prepared",
      sequence: state.nextSequence,
      occurredAt: state.occurredAt,
      payload: { details: [state.value, { command }] },
    };
    const nextState = { ...state, nextSequence: state.nextSequence + 1 };

    if (command === "fail") {
      return {
        status: "failed",
        code: "fixture.rejected",
        message: "The fixture rejected the change.",
        nextState,
        events: [event],
      };
    }

    return {
      status: "succeeded",
      nextState: {
        ...nextState,
        value: state.value + 1,
        nextSequence: state.nextSequence + 2,
      },
      events: [
        event,
        {
          ...event,
          id: `event-${nextState.nextSequence}`,
          type: "fixture.change.applied",
          sequence: nextState.nextSequence,
        },
      ],
    };
  },
};

describe("simulation contracts", () => {
  it("keeps legacy consumer types constructible through the package root", () => {
    type LegacyResult =
      | Readonly<{
          status: "succeeded";
          nextState: FixtureState;
          events: readonly SimulationEvent[];
        }>
      | Readonly<{
          status: "failed";
          code: string;
          message: string;
          nextState: FixtureState;
          events: readonly SimulationEvent[];
        }>;
    expectTypeOf<LegacyResult>().toEqualTypeOf<ExecutionResult<FixtureState>>();
    expectTypeOf(simulator.execute).toEqualTypeOf<
      (command: "apply" | "fail", state: Readonly<FixtureState>) => LegacyResult
    >();
  });

  it("returns next state with deterministic metadata and preserves emission order", () => {
    const result = simulator.execute("apply", initialState);

    expect(result.status).toBe("succeeded");
    expect(result.nextState).toEqual({
      value: 1,
      nextSequence: 3,
      occurredAt: initialState.occurredAt,
    });
    expect(
      result.events.map(({ id, sequence, occurredAt }) => [
        id,
        sequence,
        occurredAt,
      ]),
    ).toEqual([
      ["event-1", 1, initialState.occurredAt],
      ["event-2", 2, initialState.occurredAt],
    ]);
    expect(simulator.execute("apply", initialState)).toEqual(result);
    expect(initialState).toEqual({
      value: 0,
      nextSequence: 1,
      occurredAt: "2026-01-01T00:00:00.000Z",
    });
  });

  it("retains valid preceding events and explicit next state after failure", () => {
    const result: ExecutionResult<FixtureState> = simulator.execute(
      "fail",
      initialState,
    );

    expect(result).toMatchObject({
      status: "failed",
      code: "fixture.rejected",
      nextState: { ...initialState, nextSequence: 2 },
      events: [{ id: "event-1", sequence: 1, type: "fixture.change.prepared" }],
    });
    expect(result.events).toHaveLength(1);
  });

  it("round-trips nested event payloads and rejects non-JSON payload types", () => {
    const { events } = simulator.execute("apply", initialState);

    expect(JSON.parse(JSON.stringify(events))).toEqual(events);
    expectTypeOf<bigint>().not.toExtend<SimulationValue>();
    expectTypeOf<() => void>().not.toExtend<SimulationValue>();
    expectTypeOf<Readonly<{ invalid: { value: bigint } }>>().not.toExtend<
      SimulationEvent["payload"]
    >();
  });
});
