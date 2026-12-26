import type { DomainEvent } from "@devvisual/simulation-core";
import { createRunner, recorder } from "../../visualization/tool-kit";

export const LAPTOP = "192.168.1.10";
export const PRINTER = "192.168.1.20";
export const GATEWAY = "192.168.1.1";
export const PUBLIC = "198.51.100.7";
export const SERVER = "203.0.113.80";

export type RoutingState = Readonly<{
  defaultRoute: boolean;
  firewall: "ACCEPT" | "DROP";
  /** Addresses whose MAC the laptop already knows. */
  neighbours: readonly string[];
  /** Local addresses nobody answered for. */
  failed: readonly string[];
  /** Translation the router keeps while a conversation is open. */
  nat: string | null;
  /** Result of the last ping, if one ran. */
  last: "ok" | "lost" | null;
  target: string | null;
}>;

export const initialRouting: RoutingState = Object.freeze({
  defaultRoute: true,
  firewall: "ACCEPT",
  neighbours: [],
  failed: [],
  nat: null,
  last: null,
  target: null,
});

export function applyRoutingEvent(
  state: RoutingState,
  { type, payload }: DomainEvent,
): RoutingState {
  switch (type) {
    case "routing.ping.started":
      return { ...state, target: String(payload.target), last: null };
    case "routing.route.removed":
      return { ...state, defaultRoute: false, last: null, target: null };
    case "routing.route.added":
      return { ...state, defaultRoute: true, last: null, target: null };
    case "routing.firewall.changed":
      return {
        ...state,
        firewall: payload.policy === "DROP" ? "DROP" : "ACCEPT",
        last: null,
        target: null,
      };
    case "routing.arp.answered":
      return {
        ...state,
        neighbours: [...state.neighbours, String(payload.ip)],
      };
    case "routing.nat.created":
      return { ...state, nat: String(payload.entry) };
    case "routing.arp.failed":
      return {
        ...state,
        failed: [
          ...state.failed.filter((ip) => ip !== payload.ip),
          String(payload.ip),
        ].slice(-3),
        last: "lost",
      };
    case "routing.route.missing":
    case "routing.packet.dropped":
      return { ...state, last: "lost" };
    case "routing.reply.received":
      return { ...state, last: "ok" };
    default:
      return state;
  }
}

const isAddress = (text: string) =>
  /^\d{1,3}(\.\d{1,3}){3}$/.test(text) &&
  text.split(".").every((part) => Number(part) <= 255);

export const inLan = (ip: string) => ip.startsWith("192.168.1.");

const MAC: Readonly<Record<string, string>> = {
  [GATEWAY]: "02:00:00:00:00:01",
  [PRINTER]: "02:00:00:00:00:20",
};

const USAGE =
  "Thử ip route, ip neigh, ip route del default hoặc ip route add default via 192.168.1.1.";

/** Text of iputils ping, without the round-trip times this lab does not model. */
function pingReport(target: string, line: string, received: number) {
  const errors = line.includes("Unreachable") ? ", +1 errors" : "";
  return [
    `PING ${target} (${target}) 56(84) bytes of data.`,
    ...(line ? [line] : []),
    "",
    `--- ${target} ping statistics ---`,
    `1 packets transmitted, ${received} received${errors}, ${received ? 0 : 100}% packet loss`,
  ].join("\n");
}

export const runRouting = createRunner<RoutingState>("routing", {
  ping: ({ args, state }) => {
    const log = recorder(state, applyRoutingEvent);
    const rest =
      args[0] === "-c" && args[1] === "1" ? args.slice(2) : [...args];
    const target = rest[0] ?? "";
    if (rest.length !== 1 || !isAddress(target))
      return log.fail(
        "routing.invalid_arguments",
        `Nhập một địa chỉ IPv4, ví dụ ping ${SERVER}. Bài gửi đúng một gói, nên chỉ nhận thêm -c 1.`,
      );
    if (target === LAPTOP)
      return log.done(
        pingReport(target, `64 bytes from ${LAPTOP}: icmp_seq=1 ttl=64`, 1),
      );
    if (!inLan(target) && target !== SERVER)
      return log.fail(
        "routing.unsupported_destination",
        `Bài này chỉ có máy in ${PRINTER} trong mạng nội bộ và máy chủ ${SERVER} trên Internet.`,
      );
    log.emit("routing.ping.started", { target });
    const local = inLan(target);
    if (!local && !log.state.defaultRoute) {
      log.emit("routing.route.missing", { target });
      return log.fail(
        "routing.unreachable",
        "ping: connect: Network is unreachable. Bảng định tuyến không có đường nào tới địa chỉ này.",
      );
    }
    const hop = local ? target : GATEWAY;
    log.emit("routing.route.chosen", { target, hop, local });
    if (!log.state.neighbours.includes(hop)) {
      log.emit("routing.arp.asked", { ip: hop });
      if (hop !== PRINTER && hop !== GATEWAY) {
        log.emit("routing.arp.failed", { ip: hop });
        return log.fail(
          "routing.host_unreachable",
          "Không máy nào trong mạng nhận địa chỉ này.",
          pingReport(
            target,
            `From ${LAPTOP} icmp_seq=1 Destination Host Unreachable`,
            0,
          ),
        );
      }
      log.emit("routing.arp.answered", { ip: hop });
    }
    if (local) {
      log.emit("routing.packet.delivered", { target });
      log.emit("routing.reply.received", { target, ttl: 64 });
      return log.done(
        pingReport(target, `64 bytes from ${target}: icmp_seq=1 ttl=64`, 1),
      );
    }
    log.emit("routing.packet.forwarded", { target });
    if (log.state.firewall === "DROP") {
      log.emit("routing.packet.dropped", { target });
      return log.fail(
        "routing.timeout",
        "Gói tin bị bỏ im lặng nên máy bạn chỉ thấy hết thời gian chờ.",
        pingReport(target, "", 0),
      );
    }
    log.emit("routing.nat.created", {
      entry: `${LAPTOP} ⇄ ${PUBLIC} (id 7)`,
    });
    log.emit("routing.packet.arrived", { target });
    log.emit("routing.reply.returned", { target });
    log.emit("routing.reply.received", { target, ttl: 62 });
    return log.done(
      pingReport(target, `64 bytes from ${target}: icmp_seq=1 ttl=62`, 1),
    );
  },
  ip: ({ args, state }) => {
    const log = recorder(state, applyRoutingEvent);
    const line = args.join(" ");
    if (/^(r|route)( show)?$/.test(line))
      return log.done(
        [
          ...(state.defaultRoute ? [`default via ${GATEWAY} dev wlan0`] : []),
          `192.168.1.0/24 dev wlan0 proto kernel scope link src ${LAPTOP}`,
        ].join("\n"),
      );
    if (/^(n|neigh)( show)?$/.test(line))
      return log.done(
        [
          ...state.neighbours.map(
            (ip) => `${ip} dev wlan0 lladdr ${MAC[ip]} REACHABLE`,
          ),
          ...state.failed.map((ip) => `${ip} dev wlan0 FAILED`),
        ].join("\n"),
      );
    if (line === "route del default") {
      if (!state.defaultRoute)
        return log.fail(
          "routing.no_route",
          "RTNETLINK answers: No such process. Không có tuyến mặc định nào để xóa.",
        );
      log.emit("routing.route.removed");
      return log.done();
    }
    if (line.startsWith("route add default via ") && args.length === 5) {
      if (args[4] !== GATEWAY)
        return log.fail(
          "routing.invalid_gateway",
          `Error: Nexthop has invalid gateway. Cổng ra phải là một router cùng mạng, trong bài là ${GATEWAY}.`,
        );
      if (state.defaultRoute)
        return log.fail(
          "routing.exists",
          "RTNETLINK answers: File exists. Tuyến mặc định đã có.",
        );
      log.emit("routing.route.added");
      return log.done();
    }
    return log.fail("routing.invalid_arguments", USAGE);
  },
  iptables: ({ args, state }) => {
    const log = recorder(state, applyRoutingEvent);
    const [flag, chain, policy] = args;
    if (
      flag !== "-P" ||
      chain !== "FORWARD" ||
      (policy !== "DROP" && policy !== "ACCEPT") ||
      args.length !== 3
    )
      return log.fail(
        "routing.invalid_arguments",
        "Bài hỗ trợ iptables -P FORWARD DROP và iptables -P FORWARD ACCEPT, chạy trên router.",
      );
    if (state.firewall !== policy)
      log.emit("routing.firewall.changed", { policy });
    return log.done();
  },
});
