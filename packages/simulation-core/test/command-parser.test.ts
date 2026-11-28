import { describe, expect, it } from "vitest";
import { parseCommand } from "@devvisual/simulation-core";

describe("parseCommand", () => {
  it("handles whitespace, segments, empty arguments, and raw options", () => {
    expect(
      parseCommand(" \tset\u2003pre' two'\"!\" '' \"\" -x -- -7  "),
    ).toEqual({
      ok: true,
      command: { name: "set", args: ["pre two!", "", "", "-x", "--", "-7"] },
    });
  });

  it("handles escapes in each quoting mode and keeps shell syntax literal", () => {
    expect(
      parseCommand(
        'get a\\ b "a\\"b\\\\c\\q" \'a\\b\' | > ; $HOME $(get) ' +
          String.fromCharCode(96) +
          "x" +
          String.fromCharCode(96),
      ),
    ).toEqual({
      ok: true,
      command: {
        name: "get",
        args: [
          "a b",
          'a"b\\c\\q',
          "a\\b",
          "|",
          ">",
          ";",
          "$HOME",
          "$(get)",
          String.fromCharCode(96) + "x" + String.fromCharCode(96),
        ],
      },
    });
  });

  it.each([
    [" \t", "empty_input", undefined],
    ["''", "invalid_command_name", 0],
    ["  Bad", "invalid_command_name", 2],
    ["set 😀 '", "unmatched_quote", 6],
    ["set 😀\\", "trailing_escape", 5],
    ['set 😀 "x\\', "unmatched_quote", 6],
    ["set \\\n", "invalid_character", 5],
    ['set "\\\r"', "invalid_character", 6],
    ["set '\0'", "invalid_character", 5],
    ["set \u000b", "invalid_character", 4],
  ])("reports structured errors for %j", (input, code, offset) => {
    const result = parseCommand(input);
    expect(result).toMatchObject({ ok: false, code });
    if (!result.ok) expect(result.offset).toBe(offset);
  });

  it("enforces inclusive code-point and token limits", () => {
    const boundary = "get " + "😀".repeat(4092);
    expect(parseCommand(boundary).ok).toBe(true);
    expect(parseCommand(boundary + "😀")).toMatchObject({
      code: "input_too_long",
      offset: 4096,
    });
    const tokens = "get" + " x".repeat(127) + " \t";
    expect(parseCommand(tokens).ok).toBe(true);
    expect(parseCommand(tokens + "''")).toMatchObject({
      code: "too_many_tokens",
    });
  });
});
