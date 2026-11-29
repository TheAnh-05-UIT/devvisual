import { describe, expect, it } from "vitest";
import {
  applyNetworkEvent,
  initialNetworkState,
  runNetworkCommand,
} from "./network-request";

const context = {
  executionId: "request-1",
  occurredAt: "2000-01-01T00:00:00.000Z",
};

describe("network request lesson", () => {
  it("resolves DNS before the three-way TCP handshake and HTTP exchange", () => {
    const result = runNetworkCommand(
      initialNetworkState,
      "request http://learn.test/",
      context,
    );
    expect(result.status).toBe("succeeded");
    expect(result.events.map(({ type }) => type)).toEqual([
      "network.dns.queried",
      "network.dns.resolved",
      "network.tcp.syn",
      "network.tcp.synack",
      "network.tcp.ack",
      "network.http.requested",
      "network.http.responded",
    ]);
    expect(result.events.at(1)?.payload).toEqual({ address: "192.0.2.10" });
    expect(result.events.at(2)?.payload).toEqual({ port: 80 });
    expect(result.events.at(5)?.payload).toEqual({ path: "/" });
    expect(result.stdout).toBe("HTTP 200 OK");
    expect(result.nextState).toMatchObject({
      hostname: "learn.test",
      dns: "resolved",
      tcp: "established",
      http: 200,
    });
  });

  it("treats a 404 as an HTTP response from the resolved server", () => {
    const result = runNetworkCommand(
      initialNetworkState,
      "request http://learn.test/missing",
      context,
    );
    expect(result.status).toBe("succeeded");
    expect(result.stdout).toBe("HTTP 404 Not Found");
    expect(result.nextState).toMatchObject({
      dns: "resolved",
      tcp: "established",
      path: "/missing",
      http: 404,
    });
  });

  it("clears prior TCP and HTTP data when the next name is absent", () => {
    const prior = runNetworkCommand(
      initialNetworkState,
      "request http://learn.test/",
      context,
    ).nextState;
    const result = runNetworkCommand(prior, "request http://missing.test/", {
      ...context,
      executionId: "request-2",
    });
    expect(result).toMatchObject({
      status: "failed",
      error: { code: "network.nxdomain" },
      nextState: {
        hostname: "missing.test",
        dns: "nxdomain",
        address: null,
        tcp: "idle",
        port: null,
        http: "idle",
        path: null,
      },
    });
    expect(result.events.map(({ type }) => type)).toEqual([
      "network.dns.queried",
      "network.dns.nxdomain",
    ]);
    expect(result.events.reduce(applyNetworkEvent, prior)).toEqual(
      result.nextState,
    );
    expect(prior).toMatchObject({ hostname: "learn.test", http: 200 });
  });

  it.each([
    ["request", "network.invalid_arguments"],
    ["request http://learn.test/ extra", "network.invalid_arguments"],
    ["request https://learn.test/", "network.unsupported_destination"],
    ["request http://learn.test:80/", "network.unsupported_destination"],
    ["request http://learn.test/?q=1", "network.unsupported_destination"],
    ["request http://192.0.2.10/", "network.unsupported_destination"],
    ["request http://learn.test.example/", "network.unsupported_destination"],
    ["curl http://learn.test/", "unknown_command"],
  ])("rejects %s without changing the snapshot", (command, code) => {
    const result = runNetworkCommand(initialNetworkState, command, context);
    expect(result).toMatchObject({
      status: "failed",
      error: { code },
      events: [],
    });
    expect(result.nextState).toBe(initialNetworkState);
  });

  it("replays the same snapshots for identical input and context", () => {
    const run = () =>
      runNetworkCommand(
        initialNetworkState,
        "request http://learn.test/",
        context,
      );
    const result = run();
    expect(run()).toEqual(result);
    const snapshots = result.events.reduce(
      (states, event) => [
        ...states,
        applyNetworkEvent(states.at(-1) ?? initialNetworkState, event),
      ],
      [initialNetworkState],
    );
    expect(snapshots.at(4)).toMatchObject({
      tcp: "syn-ack",
      http: "idle",
      path: null,
    });
    expect(snapshots.at(6)).toMatchObject({
      tcp: "established",
      http: "requested",
      path: "/",
    });
    expect(snapshots.at(-1)).toEqual(result.nextState);
    expect(snapshots[0]).toMatchObject({
      dns: "idle",
      tcp: "idle",
      http: "idle",
    });
    expect(result.events.map(({ sequence }) => sequence)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
  });
});
