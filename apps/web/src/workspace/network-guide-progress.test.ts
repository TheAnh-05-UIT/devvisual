import { describe, expect, it } from "vitest";
import { canCompleteNetworkStep } from "./network-guide-progress";
import {
  initialNetworkState,
  runNetworkCommand,
  type NetworkState,
} from "./network-request/network-request";

const context = {
  executionId: "guided-network",
  occurredAt: "2000-01-01T00:00:00.000Z",
};
const homepage = "http://learn.test/";
const missingName = "http://missing.test/";
const missingResource = "http://learn.test/missing";

function request(url: string, state: NetworkState = initialNetworkState) {
  return runNetworkCommand(state, `request ${url}`, context);
}

describe("guided network evidence", () => {
  it("distinguishes a DNS name error from an unsupported address", () => {
    const result = request(missingName);
    const rejected = request("http://outside.test/", result.nextState);
    expect(result.nextState).toMatchObject({
      dns: "nxdomain",
      tcp: "idle",
      http: "idle",
    });
    expect(canCompleteNetworkStep("name-not-found", result)).toBe(true);
    expect(canCompleteNetworkStep("name-not-found", rejected)).toBe(false);
    expect(canCompleteNetworkStep("name-not-found", request(homepage))).toBe(
      false,
    );
  });

  it("credits the expected HTTP status and requires a fresh response", () => {
    const found = request(homepage);
    const absent = request(missingResource);
    const unchanged = request("http://outside.test/", absent.nextState);
    expect(absent.status).toBe("succeeded");
    expect(canCompleteNetworkStep("resource-not-found", absent)).toBe(true);
    expect(canCompleteNetworkStep("resource-not-found", unchanged)).toBe(false);
    expect(canCompleteNetworkStep("resource-not-found", found)).toBe(false);
    expect(canCompleteNetworkStep("response-received", found)).toBe(true);
    expect(canCompleteNetworkStep("response-received", absent)).toBe(false);
    expect(canCompleteNetworkStep(undefined, found)).toBe(false);
  });
});
