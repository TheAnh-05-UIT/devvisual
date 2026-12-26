import type { DomainEvent } from "@devvisual/simulation-core";
import { createRunner, recorder } from "../../visualization/tool-kit";

export const RANGE = "10.0.0.0/24";
export const HOSTS = ["web", "cache", "db"] as const;
export type HostId = (typeof HOSTS)[number];

export type Subnet = Readonly<{
  name: string;
  network: number;
  prefix: number;
}>;
export type Host = Readonly<{
  address: number;
  /** Prefix length the machine believes in. It can be wrong. */
  prefix: number;
  /** Subnet whose cable the machine is plugged into. */
  segment: string;
}>;
export type SubnetState = Readonly<{
  subnets: readonly Subnet[];
  hosts: Readonly<Record<HostId, Host>>;
  last: "ok" | "lost" | null;
}>;

export function parseIp(text: string): number | null {
  const parts = text.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255) return null;
    value = value * 256 + Number(part);
  }
  return value;
}
export const formatIp = (value: number) =>
  [24, 16, 8, 0].map((shift) => Math.floor(value / 2 ** shift) % 256).join(".");

export function parseCidr(text: string) {
  const [ip = "", prefix = "", ...rest] = text.split("/");
  const address = parseIp(ip);
  if (
    rest.length ||
    address === null ||
    !/^([1-9]|[12]\d|3[0-2])$/.test(prefix)
  )
    return null;
  return { address, prefix: Number(prefix) };
}
export const sizeOf = (prefix: number) => 2 ** (32 - prefix);
export const networkOf = (address: number, prefix: number) =>
  address - (address % sizeOf(prefix));
export const contains = (network: number, prefix: number, address: number) =>
  networkOf(address, prefix) === network;
/** Addresses left for machines, without the network and broadcast ones. */
export const usable = (prefix: number) => Math.max(0, sizeOf(prefix) - 2);
export const gatewayOf = ({ network }: Subnet) => network + 1;

const ip = (text: string) => parseIp(text)!;
export const initialSubnet: SubnetState = Object.freeze({
  subnets: [
    { name: "app", network: ip("10.0.0.0"), prefix: 26 },
    { name: "data", network: ip("10.0.0.64"), prefix: 26 },
  ],
  hosts: {
    web: { address: ip("10.0.0.10"), prefix: 26, segment: "app" },
    cache: { address: ip("10.0.0.20"), prefix: 26, segment: "app" },
    db: { address: ip("10.0.0.70"), prefix: 26, segment: "data" },
  },
  last: null,
});

export const isHost = (value: unknown): value is HostId =>
  HOSTS.some((name) => name === value);

export function applySubnetEvent(
  state: SubnetState,
  { type, payload }: DomainEvent,
): SubnetState {
  switch (type) {
    case "subnet.created":
      return {
        ...state,
        last: null,
        subnets: [
          ...state.subnets,
          {
            name: String(payload.name),
            network: Number(payload.network),
            prefix: Number(payload.prefix),
          },
        ].sort((a, b) => a.network - b.network),
      };
    case "subnet.deleted":
      return {
        ...state,
        last: null,
        subnets: state.subnets.filter(({ name }) => name !== payload.name),
      };
    case "subnet.host.configured": {
      const host = payload.host as HostId;
      return {
        ...state,
        last: null,
        hosts: {
          ...state.hosts,
          [host]: {
            ...state.hosts[host],
            address: Number(payload.address),
            prefix: Number(payload.prefix),
          },
        },
      };
    }
    case "subnet.ping.started":
      return { ...state, last: null };
    case "subnet.reply.received":
      return { ...state, last: "ok" };
    case "subnet.arp.unanswered":
    case "subnet.route.missing":
      return { ...state, last: "lost" };
    default:
      return state;
  }
}

function describeCidr(address: number, prefix: number) {
  const size = sizeOf(prefix);
  const network = networkOf(address, prefix);
  const netmask = 2 ** 32 - size;
  const line = (label: string, value: string) => `${label.padEnd(11)}${value}`;
  return [
    line("Address:", formatIp(address)),
    line("Netmask:", `${formatIp(netmask)} = ${prefix}`),
    line("Wildcard:", formatIp(size - 1)),
    "=>",
    line("Network:", `${formatIp(network)}/${prefix}`),
    line("HostMin:", formatIp(network + 1)),
    line("HostMax:", formatIp(network + size - 2)),
    line("Broadcast:", formatIp(network + size - 1)),
    line("Hosts/Net:", String(usable(prefix))),
  ].join("\n");
}

export const runSubnet = createRunner<SubnetState>("subnet", {
  ipcalc: ({ args, state }) => {
    const log = recorder(state, applySubnetEvent);
    const rest = args.filter(
      (arg) => arg !== "-n" && arg !== "-b" && arg !== "-nb",
    );
    const cidr = parseCidr(rest[0] ?? "");
    if (rest.length !== 1 || !cidr || cidr.prefix > 30)
      return log.fail(
        "subnet.invalid_arguments",
        "Viết địa chỉ kèm độ dài mạng từ /1 đến /30, ví dụ ipcalc -nb 10.0.0.70/26.",
      );
    return log.done(describeCidr(cidr.address, cidr.prefix));
  },
  subnet: ({ args, state }) => {
    const log = recorder(state, applySubnetEvent);
    const [verb, name = "", text = ""] = args;
    if (verb === "delete" && args.length === 2) {
      const target = state.subnets.find((item) => item.name === name);
      if (!target)
        return log.fail("subnet.not_found", `Không có subnet tên ${name}.`);
      if (Object.values(state.hosts).some(({ segment }) => segment === name))
        return log.fail(
          "subnet.in_use",
          `Subnet ${name} còn máy đang dùng nên không xóa được.`,
        );
      log.emit("subnet.deleted", { name });
      return log.done(`Đã xóa ${name}.`);
    }
    const cidr = parseCidr(text);
    if (
      verb !== "create" ||
      args.length !== 3 ||
      !/^[a-z][a-z0-9-]{0,11}$/.test(name) ||
      !cidr
    )
      return log.fail(
        "subnet.invalid_arguments",
        "Viết subnet create <tên> <dải>, ví dụ subnet create dev 10.0.0.128/27, hoặc subnet delete dev.",
      );
    const { address, prefix } = cidr;
    if (networkOf(address, prefix) !== address)
      return log.fail(
        "subnet.host_bits",
        `${text} có phần máy khác 0. Địa chỉ mạng chứa nó là ${formatIp(networkOf(address, prefix))}/${prefix}.`,
      );
    if (prefix < 24 || !contains(ip("10.0.0.0"), 24, address))
      return log.fail(
        "subnet.out_of_range",
        `Dải này nằm ngoài ${RANGE} mà công ty được cấp.`,
      );
    if (prefix > 28)
      return log.fail(
        "subnet.too_small",
        "Bài nhận subnet từ /24 đến /28. Nhỏ hơn nữa thì gần như không còn chỗ cho máy.",
      );
    if (state.subnets.some((item) => item.name === name))
      return log.fail("subnet.exists", `Đã có subnet tên ${name}.`);
    const clash = state.subnets.find(
      (item) =>
        contains(item.network, item.prefix, address) ||
        contains(address, prefix, item.network),
    );
    if (clash) {
      log.emit("subnet.conflicted", {
        name: clash.name,
        range: `${formatIp(clash.network)}/${clash.prefix}`,
        wanted: text,
      });
      return log.fail(
        "subnet.conflict",
        `${text} chồng lên subnet ${clash.name} (${formatIp(clash.network)}/${clash.prefix}).`,
      );
    }
    if (state.subnets.length >= 5)
      return log.fail("subnet.limit", "Bài vẽ tối đa năm subnet.");
    log.emit("subnet.created", { name, network: address, prefix });
    return log.done(
      `${name}: ${formatIp(address)}/${prefix}, ${usable(prefix)} địa chỉ cho máy.`,
    );
  },
  host: ({ args, state }) => {
    const log = recorder(state, applySubnetEvent);
    const [name, text = ""] = args;
    const cidr = parseCidr(text);
    if (!isHost(name) || args.length !== 2 || !cidr || cidr.prefix < 8)
      return log.fail(
        "subnet.invalid_arguments",
        "Viết host web 10.0.0.10/26. Bài có ba máy: web, cache và db.",
      );
    if (
      HOSTS.some(
        (other) =>
          other !== name && state.hosts[other].address === cidr.address,
      ) ||
      state.subnets.some((item) => gatewayOf(item) === cidr.address)
    )
      return log.fail(
        "subnet.duplicate_address",
        `${formatIp(cidr.address)} đã có máy khác dùng.`,
      );
    log.emit("subnet.host.configured", { host: name, ...cidr });
    return log.done(`${name}: ${text}`);
  },
  ping: ({ args, state }) => {
    const log = recorder(state, applySubnetEvent);
    const [from, to] = args;
    if (!isHost(from) || !isHost(to) || from === to || args.length !== 2)
      return log.fail(
        "subnet.invalid_arguments",
        "Viết ping <máy gửi> <máy nhận>, ví dụ ping web db.",
      );
    const target = formatIp(state.hosts[to].address);
    const self = formatIp(state.hosts[from].address);
    const report = (line: string, received: number) =>
      [
        `PING ${target} (${target}) 56(84) bytes of data.`,
        ...(line ? [line] : []),
        "",
        `--- ${target} ping statistics ---`,
        `1 packets transmitted, ${received} received${line.includes("Unreachable") ? ", +1 errors" : ""}, ${received ? 0 : 100}% packet loss`,
      ].join("\n");
    log.emit("subnet.ping.started", { from, to });

    /** Moves one packet. Returns where it got stuck, or null on arrival. */
    const travel = (sender: HostId, receiver: HostId, reply: boolean) => {
      const source = log.state.hosts[sender];
      const goal = log.state.hosts[receiver];
      const home = log.state.subnets.find(
        ({ name }) => name === source.segment,
      )!;
      const direct = contains(
        networkOf(source.address, source.prefix),
        source.prefix,
        goal.address,
      );
      log.emit("subnet.path.chosen", {
        from: sender,
        to: receiver,
        direct,
        reply,
      });
      if (direct) {
        if (goal.segment === source.segment) {
          log.emit("subnet.packet.delivered", {
            from: sender,
            to: receiver,
            routed: false,
            reply,
          });
          return null;
        }
        log.emit("subnet.arp.unanswered", {
          from: sender,
          to: receiver,
          reply,
        });
        return "arp";
      }
      const gateway = gatewayOf(home);
      if (
        !contains(
          networkOf(source.address, source.prefix),
          source.prefix,
          gateway,
        )
      ) {
        log.emit("subnet.route.missing", {
          from: sender,
          to: receiver,
          gateway: formatIp(gateway),
          reply,
          where: "host",
        });
        return "gateway";
      }
      const next = log.state.subnets.find(({ network, prefix }) =>
        contains(network, prefix, goal.address),
      );
      if (next?.name !== goal.segment) {
        log.emit("subnet.route.missing", {
          from: sender,
          to: receiver,
          gateway: formatIp(gateway),
          reply,
          where: "router",
        });
        return "router";
      }
      log.emit("subnet.packet.delivered", {
        from: sender,
        to: receiver,
        routed: true,
        reply,
      });
      return null;
    };

    const stuck = travel(from, to, false);
    if (stuck === "gateway")
      return log.fail(
        "subnet.unreachable",
        "ping: connect: Network is unreachable. Cổng ra nằm ngoài mạng mà máy này tin là của mình.",
      );
    if (stuck)
      return log.fail(
        "subnet.host_unreachable",
        stuck === "arp"
          ? `${from} tưởng ${to} ở cùng mạng nên hỏi ARP tại chỗ, và không ai trả lời.`
          : `Router không giao được gói tới ${target}.`,
        report(
          `From ${stuck === "arp" ? self : formatIp(gatewayOf(state.subnets.find(({ name }) => name === state.hosts[from].segment)!))} icmp_seq=1 Destination Host Unreachable`,
          0,
        ),
      );
    if (travel(to, from, true))
      return log.fail(
        "subnet.reply_lost",
        `Gói đã tới ${to}, nhưng câu trả lời không về được. Máy gửi chỉ thấy im lặng.`,
        report("", 0),
      );
    log.emit("subnet.reply.received", { from, to });
    const routed = state.hosts[from].segment !== state.hosts[to].segment;
    return log.done(
      report(`64 bytes from ${target}: icmp_seq=1 ttl=${routed ? 63 : 64}`, 1),
    );
  },
});

/** First address of the range that the company owns. */
export const BASE = parseIp("10.0.0.0")!;
