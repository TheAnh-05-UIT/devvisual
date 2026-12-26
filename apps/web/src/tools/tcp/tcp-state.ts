import type { DomainEvent } from "@devvisual/simulation-core";
import { createRunner, recorder } from "../../visualization/tool-kit";

/** RFC 6298: the first timeout and the lower bound are one second. */
export const FIRST_RTO = 1;
/** Limits used by Linux. */
const MAX_RTO = 120;
export const SYN_RETRIES = 6;
export const GIVE_UP = 924;
/** RFC 6928. */
const FIRST_WINDOW = 10;
export const MSS = 1000;

export type TcpState = Readonly<{
  clock: number;
  connected: boolean;
  linkUp: boolean;
  serverUp: boolean;
  /** Segments the application handed over so far. */
  total: number;
  /** Next segment to send. */
  next: number;
  /** Oldest segment without an ACK. */
  una: number;
  /** Times each segment was sent. */
  sent: Readonly<Record<number, number>>;
  /** Next segment the receiver can hand to its application. */
  expected: number;
  /** Segments that arrived early and wait for a gap to close. */
  held: readonly number[];
  duplicates: number;
  /** Last segment sent before fast recovery began. */
  recovery: number | null;
  cwnd: number;
  ssthresh: number | null;
  rto: number;
  timer: number | null;
  /** When the oldest segment first went unanswered. */
  since: number | null;
  /** Segments the learner asked the network to lose once. */
  drops: readonly number[];
}>;

export const initialTcp: TcpState = Object.freeze({
  clock: 0,
  connected: false,
  linkUp: true,
  serverUp: true,
  total: 0,
  next: 1,
  una: 1,
  sent: {},
  expected: 1,
  held: [],
  duplicates: 0,
  recovery: null,
  cwnd: FIRST_WINDOW,
  ssthresh: null,
  rto: FIRST_RTO,
  timer: null,
  since: null,
  drops: [],
});

export const inFlight = ({ next, una }: TcpState) => next - una;
const halved = (state: TcpState) =>
  Math.max(2, Math.floor(inFlight(state) / 2));

export function applyTcpEvent(
  state: TcpState,
  { type, payload }: DomainEvent,
): TcpState {
  const n = Number(payload.n);
  switch (type) {
    case "tcp.connection.opened":
      return {
        ...initialTcp,
        clock: state.clock,
        linkUp: state.linkUp,
        serverUp: state.serverUp,
        connected: true,
      };
    case "tcp.connection.closed":
      return {
        ...state,
        connected: false,
        timer: null,
        since: null,
        drops: [],
      };
    case "tcp.syn.retried":
      return { ...state, clock: Number(payload.at) };
    case "tcp.connection.timedout":
      return {
        ...state,
        clock: Number(payload.at),
        connected: false,
        timer: null,
        since: null,
        drops: [],
      };
    case "tcp.data.queued":
      return { ...state, total: state.total + Number(payload.count) };
    case "tcp.drop.planned":
      return { ...state, drops: [...state.drops, n] };
    case "tcp.segment.sent":
      return {
        ...state,
        next: Math.max(state.next, n + 1),
        sent: { ...state.sent, [n]: (state.sent[n] ?? 0) + 1 },
        timer: state.timer ?? state.clock + state.rto,
        since: state.since ?? state.clock,
      };
    case "tcp.segment.lost":
      return { ...state, drops: state.drops.filter((item) => item !== n) };
    case "tcp.segment.received": {
      if (n !== state.expected)
        return n < state.expected || state.held.includes(n)
          ? state
          : { ...state, held: [...state.held, n].sort((a, b) => a - b) };
      let expected = n + 1;
      while (state.held.includes(expected)) expected += 1;
      return {
        ...state,
        expected,
        held: state.held.filter((item) => item > expected),
      };
    }
    case "tcp.ack.received": {
      const ack = Number(payload.ack);
      if (ack <= state.una)
        return { ...state, duplicates: state.duplicates + 1 };
      const recovered = state.recovery === null || ack > state.recovery;
      const next = Math.max(state.next, ack);
      const slowStart = state.ssthresh === null || state.cwnd < state.ssthresh;
      return {
        ...state,
        una: ack,
        next,
        duplicates: 0,
        recovery: recovered ? null : state.recovery,
        cwnd:
          state.recovery === null && slowStart ? state.cwnd + 1 : state.cwnd,
        rto: FIRST_RTO,
        timer: next > ack ? state.clock + FIRST_RTO : null,
        since: next > ack ? state.clock : null,
      };
    }
    case "tcp.retransmit.fast":
      return {
        ...state,
        recovery: state.next - 1,
        ssthresh: halved(state),
        cwnd: halved(state),
      };
    case "tcp.timer.expired": {
      const rto = Math.min(state.rto * 2, MAX_RTO);
      return {
        ...state,
        clock: Number(payload.at),
        // RFC 5681 lowers the threshold on the first timeout only.
        ssthresh: state.rto === FIRST_RTO ? halved(state) : state.ssthresh,
        cwnd: 1,
        next: state.una,
        duplicates: 0,
        recovery: null,
        rto,
        timer: Number(payload.at) + rto,
      };
    }
    case "tcp.clock.moved":
      return { ...state, clock: Number(payload.at) };
    case "tcp.network.changed":
      return { ...state, linkUp: payload.up === true };
    case "tcp.server.changed":
      return { ...state, serverUp: payload.up === true };
    default:
      return state;
  }
}

type Log = ReturnType<typeof recorder<TcpState>>;

/** Sends one segment and handles everything that follows from it. */
function transmit(log: Log, n: number) {
  log.emit("tcp.segment.sent", { n, again: Boolean(log.state.sent[n]) });
  if (!log.state.linkUp || log.state.drops.includes(n)) {
    log.emit("tcp.segment.lost", { n });
    return;
  }
  const early = n > log.state.expected;
  log.emit("tcp.segment.received", { n, early });
  const { expected: ack, una, recovery } = log.state;
  log.emit("tcp.ack.received", { ack, duplicate: ack === una });
  if (ack === una) {
    if (log.state.duplicates === 3 && log.state.recovery === null) {
      log.emit("tcp.retransmit.fast", { n: una });
      transmit(log, una);
    }
  } else if (recovery !== null && log.state.recovery !== null)
    // Another gap from the same window (RFC 6582).
    transmit(log, log.state.una);
}

function pump(log: Log) {
  while (
    log.state.next <= log.state.total &&
    inFlight(log.state) < log.state.cwnd
  )
    transmit(log, log.state.next);
}

function progress({ una, total, timer, clock }: TcpState) {
  return una > total
    ? `Đã xác nhận đủ ${total} đoạn.`
    : `Còn chờ ACK từ đoạn ${una}. Sẽ gửi lại sau ${(timer ?? clock) - clock} giây.`;
}

const SERVER = "192.0.2.10";
export const runTcp = createRunner<TcpState>("tcp", {
  nc: ({ args, state }) => {
    const log = recorder(state, applyTcpEvent);
    const line = args.join(" ");
    if (line !== `-v ${SERVER} 80`)
      return log.fail(
        "tcp.invalid_arguments",
        `Bài có một máy chủ: nc -v ${SERVER} 80.`,
      );
    if (state.connected)
      return log.fail("tcp.connected", "Kết nối đang mở sẵn rồi.");
    log.emit("tcp.syn.sent");
    if (!state.linkUp) {
      let wait = FIRST_RTO;
      let { clock } = state;
      for (let retry = 1; retry <= SYN_RETRIES; retry += 1) {
        clock += wait;
        log.emit("tcp.syn.retried", { at: clock, retry, waited: wait });
        wait *= 2;
      }
      log.emit("tcp.connection.timedout", { at: clock + wait, syn: true });
      return log.fail(
        "tcp.connect_timeout",
        `nc: connect to ${SERVER} port 80 (tcp) failed: Connection timed out. Máy bạn đã thử trong ${clock + wait - state.clock} giây.`,
      );
    }
    if (!state.serverUp) {
      log.emit("tcp.connection.refused");
      return log.fail(
        "tcp.connection_refused",
        `nc: connect to ${SERVER} port 80 (tcp) failed: Connection refused. Máy chủ có trả lời, nhưng không chương trình nào nghe ở cổng 80.`,
      );
    }
    log.emit("tcp.synack.received");
    log.emit("tcp.connection.opened");
    return log.done(`Connection to ${SERVER} 80 port [tcp/http] succeeded!`);
  },
  send: ({ args, state }) => {
    const log = recorder(state, applyTcpEvent);
    const count = /^[1-8]$/.test(args[0] ?? "") ? Number(args[0]) : 0;
    if (!count || args.length !== 1)
      return log.fail(
        "tcp.invalid_arguments",
        "Nhập số đoạn từ 1 đến 8, ví dụ send 5.",
      );
    if (!state.connected)
      return log.fail(
        "tcp.not_connected",
        `Chưa có kết nối. Hãy chạy nc -v ${SERVER} 80.`,
      );
    if (state.total - state.una + 1 + count > 16)
      return log.fail(
        "tcp.buffer_full",
        "Vùng đệm gửi đã đầy, chương trình phải chờ các đoạn cũ được xác nhận.",
      );
    log.emit("tcp.data.queued", { count });
    pump(log);
    return log.done(progress(log.state));
  },
  drop: ({ args, state }) => {
    const log = recorder(state, applyTcpEvent);
    const position = /^[1-8]$/.test(args[0] ?? "") ? Number(args[0]) : 0;
    if (!position || args.length !== 1)
      return log.fail(
        "tcp.invalid_arguments",
        "Nhập thứ tự đoạn sẽ mất trong lần gửi tới, ví dụ drop 2.",
      );
    if (!state.connected)
      return log.fail(
        "tcp.not_connected",
        `Chưa có kết nối. Hãy chạy nc -v ${SERVER} 80.`,
      );
    const n = state.total + position;
    if (!state.drops.includes(n)) log.emit("tcp.drop.planned", { n });
    return log.done(`Đoạn ${n} sẽ bị mất ở lần gửi đầu tiên.`);
  },
  tc: ({ args, state }) => {
    const log = recorder(state, applyTcpEvent);
    const line = args.join(" ");
    const cut = line === "qdisc add dev eth0 root netem loss 100%";
    if (!cut && line !== "qdisc del dev eth0 root")
      return log.fail(
        "tcp.invalid_arguments",
        "Bài hỗ trợ tc qdisc add dev eth0 root netem loss 100% và tc qdisc del dev eth0 root.",
      );
    if (cut !== state.linkUp)
      return log.fail(
        "tcp.qdisc",
        cut
          ? "Error: Exclusivity flag on, cannot modify. Mạng đang bị cắt sẵn rồi."
          : "Error: Cannot delete qdisc with handle of zero. Mạng đang bình thường, không có gì để gỡ.",
      );
    log.emit("tcp.network.changed", { up: !cut });
    return log.done();
  },
  ss: ({ args, state }) => {
    const log = recorder(state, applyTcpEvent);
    if (args.join(" ") !== "-ti")
      return log.fail("tcp.invalid_arguments", "Bài hỗ trợ ss -ti.");
    const head = "State  Recv-Q  Send-Q  Local Address:Port  Peer Address:Port";
    if (!state.connected) return log.done(head);
    const again = Object.values(state.sent).reduce(
      (sum, times) => sum + times - 1,
      0,
    );
    const open = inFlight(state);
    const backoff = Math.log2(state.rto / FIRST_RTO);
    return log.done(
      [
        head,
        `ESTAB  0       ${String((state.total - state.una + 1) * MSS).padEnd(6)}  192.168.1.10:41000   ${SERVER}:80`,
        [
          "       reno",
          `rto:${state.rto * 1000}`,
          ...(backoff ? [`backoff:${Math.ceil(backoff)}`] : []),
          `mss:${MSS}`,
          `cwnd:${state.cwnd}`,
          ...(state.ssthresh ? [`ssthresh:${state.ssthresh}`] : []),
          ...(open ? [`unacked:${open}`] : []),
          ...(again ? [`retrans:${backoff ? 1 : 0}/${again}`] : []),
        ].join(" "),
      ].join("\n"),
    );
  },
  server: ({ args, state }) => {
    const log = recorder(state, applyTcpEvent);
    const up = args[0] === "start";
    if (args.length !== 1 || (!up && args[0] !== "stop"))
      return log.fail(
        "tcp.invalid_arguments",
        "Dùng server stop hoặc server start.",
      );
    if (up !== state.serverUp) {
      log.emit("tcp.server.changed", { up });
      if (!up && state.connected && state.linkUp)
        log.emit("tcp.connection.closed");
    }
    return log.done(up ? "Máy chủ web đang chạy." : "Máy chủ web đã tắt.");
  },
  wait: ({ args, state }) => {
    const log = recorder(state, applyTcpEvent);
    const seconds = Number(/^(\d{1,3})s$/.exec(args[0] ?? "")?.[1] ?? 0);
    if (!seconds || seconds > 600 || args.length !== 1)
      return log.fail(
        "tcp.invalid_arguments",
        "Nhập số giây từ 1s đến 600s, ví dụ wait 3s.",
      );
    const end = state.clock + seconds;
    while (log.state.timer !== null && log.state.timer <= end) {
      const { timer, since, una, rto } = log.state;
      if (since !== null && timer - since >= GIVE_UP) {
        log.emit("tcp.connection.timedout", { at: timer, syn: false });
        break;
      }
      log.emit("tcp.timer.expired", { at: timer, n: una, waited: rto });
      // The far end lost its process while the network was down.
      if (log.state.linkUp && !log.state.serverUp) {
        log.emit("tcp.connection.closed");
        break;
      }
      pump(log);
    }
    if (log.state.clock < end) log.emit("tcp.clock.moved", { at: end });
    if (state.connected && !log.state.connected)
      return log.done("Kết nối đã đứt.");
    return log.done(
      log.state.connected ? progress(log.state) : `Đã qua ${seconds} giây.`,
    );
  },
});
