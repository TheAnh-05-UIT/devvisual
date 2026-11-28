# Simulation engine architecture

Status: Owner-approved design for G003 implementation

The decision and adoption consequences are recorded in [ADR 0004](../adr/0004-bounded-command-runtime.md).

## Purpose and current contracts

`packages/simulation-core` is a framework-independent TypeScript package. Its current public exports are `SimulationValue`, recursive JSON-shaped `SimulationPayload`, `SimulationEvent`, `ExecutionResult<TState>`, and `Simulator<TCommand, TState>`. `SimulationEvent` carries `id`, `type`, `sequence`, `occurredAt`, and payload. Existing execution results distinguish `succeeded` and `failed`, always return `nextState` and events, and retain `code` and `message` on failure. Existing tests verify deterministic ordered events, unchanged input snapshots, JSON event round trips, and modeled partial failure.

The runtime preserves those exports, required properties, discriminants, and meanings. It exposes its additional fields through `CommandExecutionResult<TState>`.

## Approved architecture

Use small plain TypeScript modules with no new dependencies:

- `src/command-parser.ts` tokenizes one command line into a name and raw argument strings.
- `src/command-registry.ts` creates an immutable registry of explicitly supplied typed handlers.
- `src/execution.ts` validates context, runs parse/resolve/handler/validation, and returns an extended runtime result.
- `src/contracts.ts` holds the existing package contracts, and `src/event-data.ts` validates, sizes, and copies event data.
- `src/index.ts` retains existing exports and exports the stable runtime API.
- `test/fixtures/reference-domain.ts` defines a test-only counter domain.
- Focused parser, registry, execution, and replay tests exercise public behavior.

Domain handlers own option meanings, argument validation, state models, and domain facts. The core owns generic command syntax, dispatch, execution metadata, event validation, and result resource limits. There is no plugin loader or global registry.

## Public API design

The implementation should provide signatures equivalent to:

```ts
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

export function parseCommand(input: string): ParseResult;

export type ExecutionContext = Readonly<{
  executionId: string;
  occurredAt: string;
}>;

export type DomainEvent = Readonly<{
  type: string;
  payload: SimulationPayload;
}>;

export type CommandOutput = Readonly<{
  stdout: string;
  stderr: string;
}>;

export type HandlerOutcome<TState> =
  | Readonly<{
      status: "succeeded";
      nextState: TState;
      events: readonly DomainEvent[];
      output: CommandOutput;
    }>
  | Readonly<{
      status: "failed";
      code: string;
      message: string;
      nextState: TState;
      events: readonly DomainEvent[];
      output: CommandOutput;
    }>;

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
): CommandRegistry<TState>;

export type CommandExecutionResult<TState> = Readonly<{
  executionId: string | null;
  nextState: TState;
  events: readonly SimulationEvent[];
  stdout: string;
  stderr: string;
}> &
  (
    | Readonly<{ status: "succeeded" }>
    | Readonly<{
        status: "failed";
        error: Readonly<{ code: string; message: string }>;
      }>
  );

export function executeCommand<TState>(
  input: Readonly<{
    registry: CommandRegistry<TState>;
    state: Readonly<TState>;
    commandLine: string;
    context: ExecutionContext;
  }>,
): CommandExecutionResult<TState>;
```

`CommandExecutionResult<TState>` adds runtime metadata and output through a separate discriminated union. The existing `ExecutionResult<TState>` remains the standalone simulator contract.

## Parser grammar

The parser accepts one command line. Whitespace means ECMAScript Unicode whitespace. Whitespace outside quotes separates tokens. Single quotes preserve every enclosed character literally until the next single quote. Double quotes group characters. Outside quotes, backslash escapes the next character. In double quotes, backslash escapes only double quote and backslash. Before any other character inside double quotes, backslash remains a literal backslash and the following character is processed normally. Backslash has no escape behavior inside single quotes.

Empty quoted segments create an empty argument. Adjacent quoted and unquoted segments concatenate into one token. The command name must match [a-z][a-z0-9-]\*. Option-looking values such as -x and -- remain raw arguments for domain handling.

Reject CR, LF, NUL, and C0 control characters other than tab. Other characters, including shell metacharacters such as |, >, ;, $, and backticks, remain literal token data. No expansion or execution occurs. This is not POSIX shell compatibility. Pipelines, redirections, command substitution, variable or glob expansion, control operators, and multiple commands are unsupported.

Measure command length in Unicode code points. The initial scan checks controls even when escaped and retains at most 4,096 characters. Then tokenization counts the command name as the first token. Error offsets are zero-based Unicode code-point positions. An unmatched quote points to the opening quote, an invalid name points to the start of its token, and a trailing escape points to the backslash. Diagnostics use stable codes and short static messages.

## Registry

Construct a registry from a fixed list of definitions. Reject invalid names and duplicate names during construction. Reject prototype-like names including constructor, prototype, and **proto**. Resolve names through a Map, never inherited object properties. Return a frozen sorted copy of registered names. Do not expose mutation methods or dynamically load code. Unknown names return a structured execution failure without invoking a handler.

## Execution, state, and failures

The execution sequence is context validation, parse, safe name lookup, handler invocation, outcome validation, metadata assignment, and result construction. Parse, context, and lookup errors preserve the input state and return empty events and output. Valid read-only handlers may return the same state snapshot, no events, and bounded output.

The caller owns state snapshots. The engine passes state as Readonly<TState> (shallow readonly); domain state types must express deep readonly semantics where applicable. The engine does not clone or freeze arbitrary domain state. Handlers return the next snapshot and must not mutate the input. Tests use frozen or mutation-detecting fixtures. State serialization belongs to domain consumers.

Modeled handler failure retains its explicit next state, valid ordered events, and bounded output. It supplies a nonempty code and message. This represents partial effects only when the domain models them. Invalid handler results return a sanitized `invalid_handler_result` failure with the original input state and empty events and output. Unexpected exceptions return `internal_error` with the original input state, empty events and output, and a fixed diagnostic. Preserving the input after an unexpected exception depends on handler immutability. The engine returns the existing snapshot reference and trusts handlers to avoid arbitrary mutations and external side effects.

## Context and event metadata

The caller provides ExecutionContext.executionId and occurredAt. The caller owns uniqueness of execution IDs within the history or consumer namespace. executionId must be 1–128 Unicode code points and contain no control characters. occurredAt must be a valid canonical UTC ISO timestamp (YYYY-MM-DDTHH:mm:ss.sssZ). Invalid context fails with invalid_context before parsing or handler invocation and preserves input state. The result uses executionId: null for invalid context; valid contexts retain their supplied execution ID.

Handlers return an event type and domain payload. The runtime assigns each event a sequence starting at 1, an ID of `${executionId}:${sequence}`, and the context timestamp. Event order follows the handler array. Event types have at least two dot-separated segments, each starting with a lowercase ASCII letter and containing lowercase letters or digits. They identify domain facts. The event envelope uses `SimulationEvent`.

## Event validation and resource limits

Apply these inclusive per-execution limits:

| Resource                   |                      Limit | Measurement and boundary                                                                              |
| -------------------------- | -------------------------: | ----------------------------------------------------------------------------------------------------- |
| Command input              |  4,096 Unicode code points | Exactly 4,096 is accepted.                                                                            |
| Tokens                     |                        128 | Exactly 128 is accepted, including trailing whitespace.                                               |
| Events                     |                        128 | Exactly 128 is accepted.                                                                              |
| Combined stdout and stderr | 16,384 Unicode code points | Sum of both streams; exact limit accepted.                                                            |
| Serialized event data      |              262,144 bytes | UTF-8 bytes of the runtime-serialized event array; exact limit accepted.                              |
| Payload nesting            |                  32 levels | Root payload object is depth 1; values at depth 32 are accepted.                                      |
| Diagnostic message         |  1,024 Unicode code points | Limit applies separately to each modeled failure code and message. Engine messages are fixed strings. |
| Execution ID               |    128 Unicode code points | Minimum 1; exact maximum accepted.                                                                    |

Validate and copy payloads before publishing events. Traverse dense arrays and plain objects, including null-prototype objects with enumerable string data keys. Reject accessors, custom serialization hooks, symbol keys, cycles, functions, symbols, bigint, undefined values, non-finite numbers, unsupported prototypes, and excessive nesting. Shared acyclic subtrees are counted separately at each occurrence. Count JSON-escaped UTF-8 bytes as the engine traverses keys, values, delimiters and event metadata. The traversal stops when the budget is exceeded, and tests compare this accounting with actual serialized byte counts. Accepted event envelopes, lists, and copied payloads are frozen.

An invalid event or invalid handler outcome fails with invalid_handler_result; exceeded event/output/payload/diagnostic quotas fail with resource_limit_exceeded. Each failure uses a stable sanitized code, preserves original state, and returns no events or output. Domain handlers are trusted synchronous code. These limits bound inputs and outputs but cannot interrupt an infinite or computationally excessive handler. Handlers must bound their own computation.

The serialized event byte limit is a validation and publication quota. It bounds the serialized data the runtime accepts. Payload construction can allocate memory before validation. During validation, `Reflect.ownKeys` obtains a full property list before the byte-limited value traversal. Trusted handlers must bound their payload construction, object key counts, and synchronous computation.

The runtime reads the supplied context once, validates a snapshot, and publishes a frozen empty event list on early failures. A throwing context accessor returns `invalid_context`. A throwing registry lookup returns a sanitized `internal_error`. Promise and thenable results are invalid. The runtime attempts to observe native promise rejections through the built-in promise method without reading or invoking the result's `then` property. A custom Promise constructor or species can interfere with that observation. Trusted handlers remain responsible for any asynchronous work they start and for keeping native Promise construction behavior intact.

## Determinism and replay

Equivalent state, command text, immutable registry, and explicit context produce equivalent results. The runtime uses no clock, randomness, environment variables, browser APIs, Node APIs, or host services. Replay means executing the same ordered command history from the same initial state with the same registry and per-command contexts, then comparing each result and final state. Events alone do not reconstruct state. No public replay subsystem is required.

## Reference domain and G004 boundary

Tests use a small counter domain with `set <integer>` and `get`, semantic validation, a modeled partial failure, and a throwing handler. It demonstrates read and write behavior, event ordering, state preservation, and deterministic replay using synthetic commands.

G004 visualization consumes public results and ordered domain events and derives its own view model. It must not move domain behavior into rendering or add graph positions, animation timing, or React concepts to events. Domain simulators may depend on simulation-core; simulation-core does not depend on domains, UI, API, persistence, or infrastructure.

## Alternatives and non-goals

Raw tokens defer option semantics to accurate domain handlers. Shell emulation would promise unsupported parsing, expansion, and execution behavior. Explicit static registration meets current needs without a plugin lifecycle. Re-execution supports replay verification without event sourcing. Caller-owned snapshots preserve domain flexibility without speculative deep-clone rules.

Non-goals are POSIX shell compatibility, host command execution, real execution, filesystem or network access, full Linux/Git/Docker/network/Kubernetes simulators, visualization, persistence, event sourcing, asynchronous handlers, interruption of synchronous code, dynamic plugins, and universal state serialization.
