import { describe, expect, expectTypeOf, it } from "vitest";
import {
  createCommandRegistry,
  type CommandHandler,
} from "@devvisual/simulation-core";

type State = Readonly<{ value: number }>;
const handler: CommandHandler<State> = ({ state }) => ({
  status: "succeeded",
  nextState: state,
  events: [],
  output: { stdout: "", stderr: "" },
});

describe("createCommandRegistry", () => {
  it("snapshots definitions and exposes immutable, sorted names", () => {
    const definitions = [
      { name: "set", handler },
      { name: "get", handler },
    ];
    const registry = createCommandRegistry(definitions);
    definitions[0]!.name = "other";
    expect(registry.names()).toEqual(["get", "set"]);
    expect(Object.isFrozen(registry.names())).toBe(true);
    expect(Object.isFrozen(registry)).toBe(true);
    expect(registry.resolve("set")).toBe(handler);
    expectTypeOf(registry.resolve).returns.toEqualTypeOf<
      CommandHandler<State> | undefined
    >();
    for (const name of [
      "other",
      "constructor",
      "prototype",
      "__proto__",
      "toString",
    ]) {
      expect(registry.resolve(name)).toBeUndefined();
    }
  });

  it.each([
    "constructor",
    "prototype",
    "__proto__",
    "",
    "Bad",
    "get item",
    "get\n",
  ])("rejects invalid registration %j", (name) => {
    expect(() => createCommandRegistry([{ name, handler }])).toThrow(TypeError);
  });

  it("rejects duplicates", () => {
    expect(() =>
      createCommandRegistry([
        { name: "get", handler },
        { name: "get", handler },
      ]),
    ).toThrow(TypeError);
  });
});
