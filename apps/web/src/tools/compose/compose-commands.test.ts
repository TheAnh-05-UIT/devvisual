import { describe, expect, it } from "vitest";
import { runComposeCommand } from "./compose-commands";
import { COMPOSE_SAMPLES } from "./compose-samples";
import { composeScene } from "./compose-scene";
import {
  applyComposeEvent,
  createComposeState,
  impacts,
  type ComposeState,
} from "./compose-state";
import { parseCompose } from "./parse-compose";

const load = (source: string) =>
  createComposeState(parseCompose(source).project!);
const run = (state: ComposeState, command: string) =>
  runComposeCommand(state, command, {
    executionId: "test",
    occurredAt: "2000-01-01T00:00:00.000Z",
  });
const after = (state: ComposeState, ...commands: string[]) =>
  commands.reduce((current, command) => run(current, command).nextState, state);
const trace = (result: ReturnType<typeof run>) =>
  result.events.map(
    ({ type, payload }) =>
      `${type.replace("compose.", "")} ${String(payload.network ?? payload.volume ?? payload.service)}`,
  );
const main = load(COMPOSE_SAMPLES[0]!.source);
const jobs = load(COMPOSE_SAMPLES[1]!.source);

describe("docker compose up", () => {
  it("creates resources first, then starts in dependency order", () => {
    expect(trace(run(main, "docker compose up -d"))).toEqual([
      "network.created backend",
      "network.created frontend",
      "volume.created db-data",
      "service.created db",
      "service.created api",
      "service.created web",
      "service.started db",
      "service.healthy db",
      "service.started api",
      "service.started web",
    ]);
  });

  it("replays to the same state it returns", () => {
    const result = run(main, "docker compose up -d");
    expect(result.events.reduce(applyComposeEvent, main)).toEqual(
      result.nextState,
    );
  });

  it("changes nothing when everything already runs", () => {
    const state = after(main, "docker compose up -d");
    expect(run(state, "docker compose up -d").events).toEqual([]);
  });

  it("runs a one-shot job to completion before its dependents", () => {
    const events = trace(run(jobs, "docker compose up -d"));
    const at = (text: string) => events.indexOf(text);
    expect(at("service.healthy db")).toBeLessThan(
      at("service.started migrate"),
    );
    expect(at("service.completed migrate")).toBeLessThan(
      at("service.started api"),
    );
  });

  it("starts only the named service and what it needs", () => {
    const { containers } = after(main, "docker compose up -d api");
    expect(containers).toEqual({ db: "healthy", api: "running" });
  });

  it("holds back dependents of an unhealthy service", () => {
    const result = run(after(main, "health fail db"), "docker compose up -d");
    expect(result.status).toBe("failed");
    expect(result.nextState.containers).toEqual({
      db: "unhealthy",
      api: "created",
      web: "created",
    });
    expect(trace(result)).toContain("service.blocked api");
    const fixed = after(
      result.nextState,
      "health pass db",
      "docker compose up -d",
    );
    expect(fixed.containers).toEqual({
      db: "healthy",
      api: "running",
      web: "running",
    });
  });

  it("leaves services with a profile out unless they are named", () => {
    const state = load(
      `services:\n  a:\n    image: x\n  debug:\n    image: x\n    profiles: [tools]\n`,
    );
    expect(after(state, "docker compose up -d").containers).toEqual({
      a: "running",
    });
    expect(after(state, "docker compose up -d debug").containers).toEqual({
      debug: "running",
    });
  });

  it("stays inside the event limits for the largest project", () => {
    const names = Array.from({ length: 16 }, (_, index) => `s${index}`);
    const nets = Array.from({ length: 12 }, (_, index) => `n${index}`);
    const source = `services:\n${names
      .map(
        (name, index) =>
          `  ${name}:\n    image: x\n    healthcheck: { test: "true" }\n    networks: [${nets.join(", ")}]\n    volumes: [${nets.map((net) => `${net}:/${net}`).join(", ")}]\n${index ? `    depends_on: { s${index - 1}: { condition: service_healthy } }\n` : ""}`,
      )
      .join(
        "",
      )}networks:\n${nets.map((net) => `  ${net}:\n`).join("")}volumes:\n${nets.map((net) => `  ${net}:\n`).join("")}`;
    const result = run(load(source), "docker compose up -d");
    expect(result.status).toBe("succeeded");
    expect(result.nextState.containers.s15).toBe("healthy");
    expect(run(result.nextState, "docker compose down -v").status).toBe(
      "succeeded",
    );
  });
});

describe("a running project", () => {
  const up = after(main, "docker compose up -d");

  it("keeps dependents running and marks them when a service stops", () => {
    const state = after(up, "docker compose stop db");
    expect(state.containers).toEqual({
      db: "stopped",
      api: "running",
      web: "running",
    });
    expect(impacts(state)).toEqual([
      { service: "web", cause: "db", via: "api" },
      { service: "api", cause: "db", via: "db" },
    ]);
    expect(impacts(after(state, "docker compose up -d"))).toEqual([]);
  });

  it("connects only services that share a network", () => {
    expect(run(up, "probe web api").status).toBe("succeeded");
    expect(run(up, "probe web db")).toMatchObject({
      status: "failed",
      error: { code: "compose.unreachable" },
    });
    expect(run(up, "probe host 8080").status).toBe("succeeded");
    expect(run(up, "probe host 5432").status).toBe("failed");
  });

  it("recreates the container when a port changes", () => {
    const result = run(up, "change port web 8080 9090");
    expect(trace(result)).toEqual([
      "port.changed web",
      "service.stopped web",
      "service.removed web",
      "service.created web",
      "service.started web",
    ]);
    expect(run(result.nextState, "probe host 8080").status).toBe("failed");
    expect(run(result.nextState, "probe host 9090").status).toBe("succeeded");
  });

  it("cuts the connection when a network is removed", () => {
    const state = after(up, "change network api remove backend");
    expect(run(state, "probe api db").status).toBe("failed");
    expect(impacts(state).map(({ service }) => service)).toEqual([
      "web",
      "api",
    ]);
  });

  it("falls back to the default network when none is left", () => {
    const state = after(up, "change network web remove frontend");
    expect(
      state.project.services.find(({ name }) => name === "web")!.networks,
    ).toEqual(["default"]);
    expect(state.networks).toContain("default");
  });

  it("keeps volumes on down and removes them with -v", () => {
    expect(after(up, "docker compose down")).toMatchObject({
      containers: {},
      networks: [],
      volumes: ["db-data"],
    });
    expect(after(up, "docker compose down -v").volumes).toEqual([]);
  });

  it.each([
    "docker compose up --scale web=3",
    "docker compose stop nope",
    "docker compose logs",
    "docker ps",
    "probe web",
    "health fail web",
    "change port web 1 2",
    "change network web remove backend",
  ])("refuses %s without touching the state", (command) => {
    const result = run(up, command);
    expect(result.status).toBe("failed");
    expect(result.nextState).toEqual(up);
  });
});

it("points the diagram at the service that a step is about", () => {
  const before = after(main, "docker compose up -d");
  const { nextState, events } = run(before, "docker compose stop db");
  const scene = composeScene({ state: nextState, before, event: events[0]! });
  expect(scene.focus).toBe("service:db");
  expect(scene.nodes.map(({ id }) => id)).toContain(scene.focus);
});

describe("an application that does not retry", () => {
  const fragile = after(main, "retry off api");

  it("exits when it only waits for the container of its database", () => {
    const loose = after(fragile, "change wait api db started");
    const result = run(loose, "docker compose up -d");
    expect(trace(result).slice(6)).toEqual([
      "service.started db",
      "service.started api",
      "service.crashed api",
      "service.started web",
      "service.healthy db",
    ]);
    expect(run(result.nextState, "docker compose ps -a").stdout).toMatch(
      /api-1\s+api\s+Exited \(1\)/u,
    );
    expect(result.events.reduce(applyComposeEvent, loose)).toEqual(
      result.nextState,
    );
  });

  it("runs when it waits for the healthcheck", () => {
    expect(after(fragile, "docker compose up -d").containers.api).toBe(
      "running",
    );
  });

  it("starts at once without a crash when it retries", () => {
    const loose = after(main, "change wait api db started");
    expect(trace(run(loose, "docker compose up -d")).slice(6)).toEqual([
      "service.started db",
      "service.started api",
      "service.started web",
      "service.healthy db",
    ]);
  });
});
