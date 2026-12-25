import { describe, expect, it } from "vitest";
import { readCounterStep, runCounterCommand } from "./counter-demo";

describe("workspace counter", () => {
  it("publishes ordered intermediate values through the core runtime", () => {
    const result = runCounterCommand(0, "add 2 3", 1);

    expect(result).toMatchObject({
      status: "succeeded",
      nextState: { value: 5 },
      stdout: "Đã cập nhật: 5",
    });
    expect(result.events.map((event) => event.sequence)).toEqual([1, 2]);
    expect(result.events.map(readCounterStep)).toEqual([
      { amount: 2, value: 2 },
      { amount: 3, value: 5 },
    ]);
    expect(runCounterCommand(0, "add 2 3", 1)).toEqual(result);
  });

  it.each(["add 1 nope", "add 1 9", "add", "add 1 1 1 1 1 1", "add 1e0"])(
    "rejects the whole invalid operation %s",
    (command) => {
      expect(runCounterCommand(95, command, 1)).toMatchObject({
        status: "failed",
        nextState: { value: 95 },
        events: [],
      });
    },
  );

  it("reads without changing state or publishing events", () => {
    expect(runCounterCommand(99, "show", 2)).toMatchObject({
      status: "succeeded",
      nextState: { value: 99 },
      events: [],
      stdout: "Giá trị: 99",
    });
  });
});
