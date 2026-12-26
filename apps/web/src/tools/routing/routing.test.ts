import { expect, it } from "vitest";
import {
  initialRouting,
  runRouting,
  SERVER,
  type RoutingState,
} from "./routing-state";

function play(...commands: string[]) {
  let state: RoutingState = initialRouting;
  return commands.map((command, index) => {
    const result = runRouting(state, command, index);
    state = result.nextState;
    return result;
  });
}
const types = (result: ReturnType<typeof runRouting>) =>
  result.events.map(({ type }) => type.replace("routing.", ""));

it("asks ARP once and keeps local traffic away from the router", () => {
  const [first, second] = play("ping 192.168.1.20", "ping 192.168.1.20");
  expect(types(first!)).toEqual([
    "ping.started",
    "route.chosen",
    "arp.asked",
    "arp.answered",
    "packet.delivered",
    "reply.received",
  ]);
  expect(types(second!)).not.toContain("arp.asked");
  expect(second!.stdout).toContain("icmp_seq=1 ttl=64");
});

it("translates the source address before a packet leaves for the Internet", () => {
  const [result] = play(`ping ${SERVER}`);
  expect(types(result!).slice(-4)).toEqual([
    "nat.created",
    "packet.arrived",
    "reply.returned",
    "reply.received",
  ]);
  expect(result!.stdout).toContain("1 received, 0% packet loss");
});

it("tells a missing route, a silent drop and an unused address apart", () => {
  const [, noRoute, local] = play(
    "ip route del default",
    `ping ${SERVER}`,
    "ping 192.168.1.20",
  );
  expect(noRoute).toMatchObject({
    status: "failed",
    error: { code: "routing.unreachable" },
  });
  expect(noRoute!.stdout).toBe("");
  expect(local!.status).toBe("succeeded");

  const [, dropped, , repaired] = play(
    "iptables -P FORWARD DROP",
    `ping ${SERVER}`,
    "iptables -P FORWARD ACCEPT",
    `ping ${SERVER}`,
  );
  expect(types(dropped!)).toContain("packet.dropped");
  expect(types(dropped!)).not.toContain("nat.created");
  expect(dropped!.stdout).toContain("100% packet loss");
  expect(repaired!.status).toBe("succeeded");

  const [unused, neighbours] = play("ping 192.168.1.99", "ip neigh");
  expect(unused!.stdout).toContain("Destination Host Unreachable");
  expect(neighbours!.stdout).toBe("192.168.1.99 dev wlan0 FAILED");
});

it("answers route changes the way iproute2 does", () => {
  const [exists, removed, missing, bad, added] = play(
    "ip route add default via 192.168.1.1",
    "ip route del default",
    "ip route del default",
    "ip route add default via 10.9.9.9",
    "ip route add default via 192.168.1.1",
  );
  const message = (result: typeof exists) =>
    result?.status === "failed" ? result.error.message : "";
  expect(message(exists)).toContain("RTNETLINK answers: File exists");
  expect(removed!.stdout).toBe("");
  expect(message(missing)).toContain("RTNETLINK answers: No such process");
  expect(message(bad)).toContain("Nexthop has invalid gateway");
  expect(added!.nextState.defaultRoute).toBe(true);
});
