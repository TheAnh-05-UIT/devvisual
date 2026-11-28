export type ParsedCommand = Readonly<{
  name: string;
  args: readonly string[];
}>;

export type ParseErrorCode =
  | "empty_input"
  | "input_too_long"
  | "too_many_tokens"
  | "invalid_character"
  | "invalid_command_name"
  | "unmatched_quote"
  | "trailing_escape";

export type ParseResult =
  | Readonly<{ ok: true; command: ParsedCommand }>
  | Readonly<{
      ok: false;
      code: ParseErrorCode;
      message: string;
      offset?: number;
    }>;

const MAX_COMMAND_CODE_POINTS = 4096;
const MAX_TOKENS = 128;
const PARSE_MESSAGES: Record<ParseErrorCode, string> = {
  empty_input: "Enter a command.",
  input_too_long: "Command exceeds 4,096 Unicode code points.",
  too_many_tokens: "Command exceeds 128 tokens.",
  invalid_character: "Command contains a disallowed control character.",
  invalid_command_name: "Expected a lowercase command name.",
  unmatched_quote: "Command contains an unmatched quote.",
  trailing_escape: "Command ends with an escape character.",
};

export function isCommandName(name: string): boolean {
  return /^[a-z][a-z0-9-]*$/u.test(name);
}

function fail(code: ParseErrorCode, offset?: number): ParseResult {
  const error = { ok: false as const, code, message: PARSE_MESSAGES[code] };
  return offset === undefined ? error : { ...error, offset };
}

export function parseCommand(input: string): ParseResult {
  const characters: string[] = [];
  for (const character of input) {
    if (characters.length === MAX_COMMAND_CODE_POINTS) {
      return fail("input_too_long", characters.length);
    }
    if (character.charCodeAt(0) < 32 && character !== "\t") {
      return fail("invalid_character", characters.length);
    }
    characters.push(character);
  }

  const tokens: string[] = [];
  let token = "";
  let tokenStarted = false;
  let commandStart = 0;
  let quote: "'" | '"' | undefined;
  let quoteStart = 0;

  for (let offset = 0; offset < characters.length; offset += 1) {
    const character = characters[offset]!;
    if (!quote && /\s/u.test(character)) {
      if (tokenStarted) {
        tokens.push(token);
        tokenStarted = false;
        token = "";
      }
      continue;
    }
    if (!tokenStarted) {
      if (tokens.length === MAX_TOKENS) return fail("too_many_tokens", offset);
      if (tokens.length === 0) commandStart = offset;
      tokenStarted = true;
    }

    if (character === "\\" && quote !== "'") {
      const next = characters[offset + 1];
      if (next === undefined && !quote) return fail("trailing_escape", offset);
      if (next !== undefined && (!quote || next === "\\" || next === '"')) {
        token += next;
        offset += 1;
        continue;
      }
    }
    if (quote && character === quote) {
      quote = undefined;
    } else if (!quote && (character === "'" || character === '"')) {
      quote = character;
      quoteStart = offset;
    } else {
      token += character;
    }
  }
  if (quote) return fail("unmatched_quote", quoteStart);
  if (tokenStarted) tokens.push(token);

  const [name, ...args] = tokens;
  if (name === undefined) return fail("empty_input");
  if (!isCommandName(name)) return fail("invalid_command_name", commandStart);
  return { ok: true, command: { name, args } };
}
