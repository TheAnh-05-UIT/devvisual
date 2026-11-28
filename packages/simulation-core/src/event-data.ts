import type { ExecutionContext } from "./command-registry.js";
import type {
  SimulationEvent,
  SimulationPayload,
  SimulationValue,
} from "./contracts.js";

const MAX_EVENTS = 128;
const MAX_EVENT_BYTES = 262_144;
const MAX_PAYLOAD_DEPTH = 32;
export const INVALID_RESULT = Symbol("invalid handler result");
export const LIMIT_EXCEEDED = Symbol("handler result exceeds a limit");

export function ownData(value: unknown, key: PropertyKey): unknown {
  if (typeof value !== "object" || value === null) throw INVALID_RESULT;
  const property = Object.getOwnPropertyDescriptor(value, key);
  if (!property || !Object.hasOwn(property, "value")) throw INVALID_RESULT;
  return property.value;
}

// JSON uses short escapes for these controls and \uXXXX for the others.
function jsonStringBytes(character: string): number {
  const point = character.codePointAt(0)!;
  if ('"\\\b\f\n\r\t'.includes(character)) return 2;
  if (point < 32 || (point >= 0xd800 && point <= 0xdfff)) return 6;
  if (point < 0x80) return 1;
  if (point < 0x800) return 2;
  return point < 0x10000 ? 3 : 4;
}

export function buildEvents(
  drafts: unknown,
  context: ExecutionContext,
): readonly SimulationEvent[] {
  if (!Array.isArray(drafts)) throw INVALID_RESULT;
  if (drafts.length > MAX_EVENTS) throw LIMIT_EXCEEDED;

  let remaining = MAX_EVENT_BYTES;
  const ancestors = new Set<object>();
  function spend(bytes: number): void {
    remaining -= bytes;
    if (remaining < 0) throw LIMIT_EXCEEDED;
  }
  function countString(value: string): void {
    spend(2); // Surrounding quotes.
    for (const character of value) spend(jsonStringBytes(character));
  }

  function copyValue(value: unknown, depth: number): SimulationValue {
    if (depth > MAX_PAYLOAD_DEPTH) throw LIMIT_EXCEEDED;
    if (typeof value === "string") {
      countString(value);
      return value;
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      spend(JSON.stringify(value).length);
      return value === 0 ? 0 : value;
    }
    if (value === null || typeof value === "boolean") {
      spend(value === false ? 5 : 4);
      return value;
    }
    if (typeof value !== "object" || ancestors.has(value)) throw INVALID_RESULT;
    ancestors.add(value);
    const copy = Array.isArray(value)
      ? copyArray(value, depth)
      : copyObject(value, depth);
    ancestors.delete(value);
    return copy;
  }

  function copyArray(
    value: readonly unknown[],
    depth: number,
  ): SimulationValue {
    if (Object.getPrototypeOf(value) !== Array.prototype) throw INVALID_RESULT;
    spend(2 + Math.max(value.length - 1, 0)); // Brackets and commas.
    if (value.length > remaining) throw LIMIT_EXCEEDED;
    if (Reflect.ownKeys(value).length !== value.length + 1)
      throw INVALID_RESULT;
    const copy: SimulationValue[] = [];
    for (let index = 0; index < value.length; index += 1) {
      copy.push(copyValue(ownData(value, index), depth + 1));
    }
    return Object.freeze(copy);
  }

  function copyObject(value: object, depth: number): SimulationPayload {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null)
      throw INVALID_RESULT;
    spend(2); // Braces.
    const entries: [string, SimulationValue][] = [];
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") throw INVALID_RESULT;
      const property = Object.getOwnPropertyDescriptor(value, key);
      if (!property?.enumerable || !Object.hasOwn(property, "value")) {
        throw INVALID_RESULT;
      }
      spend(entries.length === 0 ? 1 : 2); // Colon and optional comma.
      countString(key);
      entries.push([key, copyValue(property.value, depth + 1)]);
    }
    return Object.freeze(Object.fromEntries(entries));
  }

  spend(2 + Math.max(drafts.length - 1, 0)); // Event array brackets and commas.
  const events: SimulationEvent[] = [];
  for (let index = 0; index < drafts.length; index += 1) {
    const draft = ownData(drafts, index);
    const type = ownData(draft, "type");
    const payload = ownData(draft, "payload");
    if (
      typeof type !== "string" ||
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    ) {
      throw INVALID_RESULT;
    }

    // Size the type before matching syntax so the regex only scans bounded data.
    countString(type);
    if (!/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/u.test(type))
      throw INVALID_RESULT;
    const sequence = index + 1;
    const id = context.executionId + ":" + sequence;
    const occurredAt = context.occurredAt;
    // This ASCII envelope uses two empty strings and null as placeholders.
    const envelope = JSON.stringify({
      id: "",
      type: "",
      sequence,
      occurredAt,
      payload: null,
    });
    spend(envelope.length - '""""null'.length);
    countString(id);
    events.push(
      Object.freeze({
        id,
        type,
        sequence,
        occurredAt,
        payload: copyValue(payload, 1) as SimulationPayload,
      }),
    );
  }
  return Object.freeze(events);
}
