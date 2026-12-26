import { expect, it } from "vitest";
import {
  initialMonitoring,
  runMonitoring,
  statusOf,
  type MonitoringState,
} from "./monitoring-state";

function play(...commands: string[]) {
  let state: MonitoringState = initialMonitoring;
  return commands.map((command, index) => {
    const result = runMonitoring(state, command, index);
    state = result.nextState;
    return result;
  });
}
const cpu = (state: MonitoringState) => statusOf(state.alerts.HighCPU);

it("needs the scrape, the for period and the group wait before a message", () => {
  const [loaded, pending, , sent] = play(
    "load 95",
    "wait 15s",
    "wait 1m",
    "wait 30s",
  );
  expect(loaded!.nextState.samples).toEqual([35]);
  expect(cpu(pending!.nextState)).toBe("pending");
  expect(cpu(sent!.nextState)).toBe("firing");
  expect(sent!.nextState).toMatchObject({ clock: 105, inbox: 1 });
});

it("ignores a short spike", () => {
  const [, , , calm] = play("load 95", "wait 30s", "load 30", "wait 2m");
  expect(calm!.nextState.inbox).toBe(0);
  expect(calm!.events.map(({ type }) => type)).toContain(
    "monitoring.alert.cancelled",
  );
});

it("goes quiet when the exporter dies, until InstanceDown watches it", () => {
  const results = play(
    "load 95",
    "wait 2m",
    "exporter stop",
    "wait 2m",
    "rule add InstanceDown",
    "wait 2m",
  );
  expect(cpu(results[3]!.nextState)).toBe("inactive");
  expect(results[3]!.nextState.inbox).toBe(1);
  expect(statusOf(results[5]!.nextState.alerts.InstanceDown)).toBe("firing");
  expect(results[5]!.nextState.inbox).toBe(2);
});

it("asks for a matcher and a comment before it silences", () => {
  const [bare, uncommented, silenced, , quiet, , heard] = play(
    "amtool silence add",
    "amtool silence add alertname=HighCPU",
    'amtool silence add alertname=HighCPU -c "bảo trì"',
    "load 95",
    "wait 2m",
    "amtool silence expire",
    "wait 15s",
  );
  expect(bare?.status === "failed" && bare.error.message).toContain(
    "no matchers specified",
  );
  expect(
    uncommented?.status === "failed" && uncommented.error.message,
  ).toContain("comment required");
  expect(silenced!.stdout).toMatch(/^[0-9a-f-]{36}$/);
  expect(cpu(quiet!.nextState)).toBe("firing");
  expect(quiet!.nextState.inbox).toBe(0);
  expect(heard!.nextState.inbox).toBe(1);
});
