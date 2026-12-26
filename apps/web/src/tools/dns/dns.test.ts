import { expect, it } from "vitest";
import { initialDns, runDns, type DnsState } from "./dns-state";

const WWW = "dig www.example.com";
function play(...commands: string[]) {
  let state: DnsState = initialDns;
  return commands.map((command, index) => {
    const result = runDns(state, command, index);
    state = result.nextState;
    return result;
  });
}
const servers = (result: ReturnType<typeof runDns>) =>
  result.events
    .filter(({ type }) => type.startsWith("dns.server."))
    .map(({ payload }) => payload.server);

it("walks from the root to the owner once, then answers from the cache", () => {
  const [first, , second] = play(WWW, "wait 60s", WWW);
  expect(servers(first!)).toEqual(["root", "tld", "authority"]);
  expect(first!.stdout).toContain("www.example.com.\t300\tIN\tA\t203.0.113.10");
  expect(servers(second!)).toEqual([]);
  expect(second!.stdout).toContain("\t240\tIN\tA");
});

it("keeps an old address until its TTL ends", () => {
  const [, , stale, direct, , fresh] = play(
    WWW,
    "zone set www 203.0.113.20",
    WWW,
    "dig @ns1.example.com www.example.com",
    "wait 5m",
    WWW,
  );
  expect(stale!.stdout).toContain("203.0.113.10");
  expect(direct!.stdout).toContain("203.0.113.20");
  expect(direct!.stdout).toContain("qr aa rd");
  expect(fresh!.stdout).toContain("203.0.113.20");
  // The delegation lives for two days, so the upper levels are not asked again.
  expect(servers(fresh!)).toEqual(["authority"]);
});

it("remembers that a name does not exist", () => {
  const [missing, , still, , found] = play(
    "dig shop.example.com",
    "zone set shop 203.0.113.30 60",
    "dig shop.example.com",
    "wait 5m",
    "dig shop.example.com",
  );
  expect(missing!.stdout).toContain("status: NXDOMAIN");
  expect(still!.stdout).toContain("status: NXDOMAIN");
  expect(found!.stdout).toContain("\t60\tIN\tA\t203.0.113.30");
});

it("survives a dead name server only while the cache is valid", () => {
  const [, , cachedAnswer, , failed, , repaired] = play(
    WWW,
    "ns1 stop",
    WWW,
    "wait 5m",
    WWW,
    "ns1 start",
    WWW,
  );
  expect(cachedAnswer!.stdout).toContain("NOERROR");
  expect(failed!.stdout).toContain("status: SERVFAIL");
  expect(repaired!.stdout).toContain("NOERROR");
});

it("asks the root again after a flush and names what it ignores", () => {
  const [, , again, unknown] = play(
    WWW,
    "rndc flush",
    WWW,
    "dig www.example.com MX",
  );
  expect(servers(again!)).toEqual(["root", "tld", "authority"]);
  expect(unknown?.status === "failed" && unknown.error.message).toContain("MX");
});
