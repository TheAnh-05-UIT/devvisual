export type SharedScenario = Readonly<{
  lab: string;
  source: string;
  commands: readonly string[];
  expiresAt: Date;
}>;

export type ShareFailure =
  | "unavailable"
  | "rate_limited"
  | "rejected"
  | "not_found";

export type ShareResult<T> =
  | Readonly<{ ok: true; value: T }>
  | Readonly<{ ok: false; failure: ShareFailure }>;

const API = `${(import.meta.env.VITE_API_ORIGIN ?? "").replace(/\/$/, "")}/api/v1`;
const ENDPOINT = `${API}/shared-scenarios`;
const TIMEOUT_MS = 10_000;

async function call<T>(
  path: string,
  init: RequestInit,
  read: (body: unknown) => T | null,
): Promise<ShareResult<T>> {
  try {
    const response = await fetch(ENDPOINT + path, {
      ...init,
      credentials: "omit",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      const failure =
        response.status === 429
          ? "rate_limited"
          : response.status === 422 || response.status === 413
            ? "rejected"
            : // A static host without the API also answers 404, but not in JSON.
              response.status === 404 &&
                response.headers.get("content-type")?.includes("json")
              ? "not_found"
              : "unavailable";
      return { ok: false, failure };
    }
    const value = read(await response.json());
    return value ? { ok: true, value } : { ok: false, failure: "unavailable" };
  } catch {
    return { ok: false, failure: "unavailable" };
  }
}

/** Asks whether the API and its database answer. */
export async function sharingAvailable(): Promise<boolean> {
  try {
    const response = await fetch(`${API}/health/ready`, {
      credentials: "omit",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok && isRecord(await response.json());
  } catch {
    return false;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export function createShare(input: {
  lab: string;
  source: string;
  commands: readonly string[];
  expiresInDays: 1 | 7 | 30;
}): Promise<ShareResult<{ id: string; expiresAt: Date }>> {
  return call(
    "",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lab: input.lab,
        source: input.source,
        commands: input.commands,
        expires_in_days: input.expiresInDays,
      }),
    },
    (body) =>
      isRecord(body) &&
      typeof body.id === "string" &&
      typeof body.expires_at === "string"
        ? { id: body.id, expiresAt: new Date(body.expires_at) }
        : null,
  );
}

export function readShare(id: string): Promise<ShareResult<SharedScenario>> {
  return call(`/${encodeURIComponent(id)}`, {}, (body) =>
    isRecord(body) &&
    typeof body.lab === "string" &&
    typeof body.source === "string" &&
    typeof body.expires_at === "string" &&
    Array.isArray(body.commands) &&
    body.commands.every((command) => typeof command === "string")
      ? {
          lab: body.lab,
          source: body.source,
          commands: body.commands as string[],
          expiresAt: new Date(body.expires_at),
        }
      : null,
  );
}

export function formatDate(date: Date) {
  return date.toLocaleDateString("vi-VN", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
}
