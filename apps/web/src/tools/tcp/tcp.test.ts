import { expect, it } from "vitest";
import { initialTcp, runTcp, type TcpState } from "./tcp-state";

const CONNECT = "nc -v 192.0.2.10 80";
const CUT = "tc qdisc add dev eth0 root netem loss 100%";
const RESTORE = "tc qdisc del dev eth0 root";
function play(...commands: string[]) {
  let state: TcpState = initialTcp;
  return commands.map((command, index) => {
    const result = runTcp(state, command, index);
    state = result.nextState;
    return result;
  });
}
const of = (result: ReturnType<typeof runTcp> | undefined, type: string) =>
  result!.events.filter((event) => event.type === `tcp.${type}`);

it("acknowledges every segment of a healthy connection", () => {
  const [opened, sent] = play(CONNECT, "send 5");
  expect(opened!.stdout).toContain("succeeded!");
  expect(of(sent, "ack.received").map(({ payload }) => payload.ack)).toEqual([
    2, 3, 4, 5, 6,
  ]);
  expect(sent!.nextState).toMatchObject({ una: 6, expected: 6, timer: null });
});

it("resends at once after three duplicate ACKs", () => {
  const [, , sent] = play(CONNECT, "drop 2", "send 5");
  expect(of(sent, "retransmit.fast").map(({ payload }) => payload.n)).toEqual([
    2,
  ]);
  expect(of(sent, "timer.expired")).toEqual([]);
  expect(sent!.nextState).toMatchObject({ una: 6, clock: 0, sent: { 2: 2 } });
  expect(sent!.nextState.cwnd).toBeLessThan(10);
});

it("fills two gaps of one window without waiting for the clock", () => {
  const results = play(CONNECT, "drop 2", "drop 4", "send 8");
  const last = results.at(-1)!;
  expect(of(last, "retransmit.fast")).toHaveLength(1);
  expect(last.nextState).toMatchObject({ una: 9, sent: { 2: 2, 4: 2 } });
});

it("needs the timer when the last segment is lost", () => {
  const [, , sent, waited] = play(CONNECT, "drop 5", "send 5", "wait 1s");
  expect(sent!.nextState).toMatchObject({ una: 5, timer: 1 });
  expect(of(sent, "retransmit.fast")).toEqual([]);
  expect(of(waited, "timer.expired")).toHaveLength(1);
  expect(waited!.nextState).toMatchObject({ una: 6, timer: null });
});

it("doubles the wait while the network is cut and resumes on its own schedule", () => {
  const [, , , cut, , early, resumed] = play(
    CONNECT,
    CUT,
    "send 3",
    "wait 7s",
    RESTORE,
    "wait 1s",
    "wait 7s",
  );
  expect(of(cut, "timer.expired").map(({ payload }) => payload.at)).toEqual([
    1, 3, 7,
  ]);
  expect(cut!.nextState).toMatchObject({ rto: 8, timer: 15, cwnd: 1 });
  expect(early!.nextState.una).toBe(1);
  expect(resumed!.nextState).toMatchObject({ clock: 15, una: 4 });
});

it("gives up on a connection that stays silent", () => {
  const results = play(CONNECT, CUT, "send 1", "wait 600s", "wait 600s");
  expect(results[3]!.nextState.connected).toBe(true);
  expect(results[4]!.nextState.connected).toBe(false);
  expect(of(results[4], "connection.timedout")).toHaveLength(1);
});

it("tells a refused connection from a silent network", () => {
  const [, refused, , , silent] = play(
    "server stop",
    CONNECT,
    "server start",
    CUT,
    CONNECT,
  );
  expect(refused?.status === "failed" && refused.error.message).toContain(
    "Connection refused",
  );
  expect(refused!.nextState.clock).toBe(0);
  expect(silent?.status === "failed" && silent.error.message).toContain(
    "Connection timed out",
  );
  expect(of(silent, "syn.retried")).toHaveLength(6);
  expect(silent!.nextState.clock).toBe(127);
});
