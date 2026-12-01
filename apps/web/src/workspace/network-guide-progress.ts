import type { CommandExecutionResult } from "@devvisual/simulation-core";
import type { NetworkGuide } from "../learning/network-guide";
import type { NetworkState } from "./network-request/network-request";

export function canCompleteNetworkStep(
  check: NetworkGuide["steps"][number]["check"] | undefined,
  result: CommandExecutionResult<NetworkState>,
): boolean {
  if (!check) return false;
  const state = result.nextState;
  const last = result.events.at(-1);
  if (check === "name-not-found") {
    return (
      result.status === "failed" &&
      result.error.code === "network.nxdomain" &&
      last?.type === "network.dns.nxdomain" &&
      state.dns === "nxdomain" &&
      state.tcp === "idle" &&
      state.http === "idle"
    );
  }
  const expectedStatus = check === "response-received" ? 200 : 404;
  return (
    result.status === "succeeded" &&
    state.dns === "resolved" &&
    state.tcp === "established" &&
    state.http === expectedStatus &&
    last?.type === "network.http.responded" &&
    last.payload.status === expectedStatus
  );
}
