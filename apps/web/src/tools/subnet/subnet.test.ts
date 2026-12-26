import { expect, it } from "vitest";
import {
  formatIp,
  initialSubnet,
  networkOf,
  parseIp,
  runSubnet,
  type SubnetState,
} from "./subnet-state";

function play(...commands: string[]) {
  let state: SubnetState = initialSubnet;
  return commands.map((command, index) => {
    const result = runSubnet(state, command, index);
    state = result.nextState;
    return result;
  });
}
const failure = (result: ReturnType<typeof runSubnet> | undefined) =>
  result?.status === "failed" ? result.error.code : null;

it("computes ranges for high addresses too", () => {
  expect(formatIp(networkOf(parseIp("192.168.200.77")!, 26))).toBe(
    "192.168.200.64",
  );
  expect(parseIp("10.0.0.300")).toBeNull();
});

it("prints the numbers ipcalc prints", () => {
  const [result] = play("ipcalc -nb 10.0.0.70/26");
  for (const line of [
    "Netmask:   255.255.255.192 = 26",
    "Wildcard:  0.0.0.63",
    "Network:   10.0.0.64/26",
    "HostMin:   10.0.0.65",
    "HostMax:   10.0.0.126",
    "Broadcast: 10.0.0.127",
    "Hosts/Net: 62",
  ])
    expect(result!.stdout).toContain(line);
});

it("sends local traffic straight and other traffic through the router", () => {
  const [local, remote] = play("ping web cache", "ping web db");
  const routed = (result: typeof local) =>
    result!.events
      .filter(({ type }) => type === "subnet.packet.delivered")
      .map(({ payload }) => payload.routed);
  expect(routed(local)).toEqual([false, false]);
  expect(routed(remote)).toEqual([true, true]);
  expect(remote!.stdout).toContain("ttl=63");
});

it("rejects a range that overlaps or does not start on its boundary", () => {
  const results = play(
    "subnet create test 10.0.0.32/27",
    "subnet create big 10.0.0.0/25",
    "subnet create odd 10.0.0.130/27",
    "subnet create far 10.0.1.0/26",
    "subnet create dev 10.0.0.128/27",
    "subnet delete app",
  );
  expect(results.map(failure)).toEqual([
    "subnet.conflict",
    "subnet.conflict",
    "subnet.host_bits",
    "subnet.out_of_range",
    null,
    "subnet.in_use",
  ]);
});

it("breaks only the targets that a wrong mask covers", () => {
  const [, local, remote, , repaired] = play(
    "host web 10.0.0.10/24",
    "ping web cache",
    "ping web db",
    "host web 10.0.0.10/26",
    "ping web db",
  );
  expect(failure(local)).toBeNull();
  expect(failure(remote)).toBe("subnet.host_unreachable");
  expect(remote!.stdout).toContain(
    "From 10.0.0.10 icmp_seq=1 Destination Host Unreachable",
  );
  expect(failure(repaired)).toBeNull();
});

it("loses the reply when the other machine has the wrong mask", () => {
  const [, result] = play("host db 10.0.0.70/24", "ping web db");
  expect(failure(result)).toBe("subnet.reply_lost");
  expect(result!.stdout).toContain("100% packet loss");
  expect(result!.stdout).not.toContain("Unreachable");
});

it("cannot use a gateway outside of its own range", () => {
  const [, result] = play("host web 10.0.0.10/29", "ping web db");
  expect(failure(result)).toBe("subnet.unreachable");
});
