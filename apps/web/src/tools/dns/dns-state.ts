import type { DomainEvent } from "@devvisual/simulation-core";
import { columns, createRunner, recorder } from "../../visualization/tool-kit";

export const ZONE = "example.com";
export const NEGATIVE_TTL = 300;
/** Time a delegation from the root or from .com stays in the cache. */
const DELEGATION_TTL = 172800;
const RESOLVER = "192.168.1.1";

export const SERVERS = {
  root: { name: "a.root-servers.net", serves: "." },
  tld: { name: "a.gtld-servers.net", serves: "com." },
  authority: { name: "ns1.example.com", serves: "example.com." },
} as const;
export type ServerId = keyof typeof SERVERS;

export type CacheEntry = Readonly<{
  /** Full name, with the final dot. */
  name: string;
  type: "A" | "NS" | "NXDOMAIN";
  value: string;
  expires: number;
}>;

export type DnsState = Readonly<{
  clock: number;
  /** What the owner of the domain published. */
  records: Readonly<Record<string, Readonly<{ ip: string; ttl: number }>>>;
  cache: readonly CacheEntry[];
  authorityUp: boolean;
  /** Address the learner's computer received last. */
  answer: string | null;
  /** What a customer heard from the resolver, and what the owner of the
   * domain heard from ns1. They can differ. */
  heard: Readonly<{ customer: string | null; owner: string | null }>;
}>;

export const initialDns: DnsState = Object.freeze({
  clock: 0,
  records: { www: { ip: "203.0.113.10", ttl: 300 } },
  cache: [],
  authorityUp: true,
  answer: null,
  heard: { customer: null, owner: null },
});

export const cached = (state: DnsState, name: string, type?: string) =>
  state.cache.find(
    (entry) =>
      entry.name === name &&
      (type ? entry.type === type : entry.type !== "NS") &&
      entry.expires > state.clock,
  );

export function applyDnsEvent(
  state: DnsState,
  { type, payload }: DomainEvent,
): DnsState {
  switch (type) {
    case "dns.query.sent":
      return {
        ...state,
        answer: null,
        heard: { ...state.heard, customer: null },
      };
    case "dns.authority.queried":
      return { ...state, heard: { ...state.heard, owner: null } };
    case "dns.cache.stored": {
      const entry: CacheEntry = {
        name: String(payload.name),
        type: payload.type as CacheEntry["type"],
        value: String(payload.value),
        expires: state.clock + Number(payload.ttl),
      };
      return {
        ...state,
        cache: [
          ...state.cache.filter(
            (item) =>
              item.name !== entry.name ||
              (item.type === "NS") !== (entry.type === "NS"),
          ),
          entry,
        ],
      };
    }
    case "dns.answer.received":
      return {
        ...state,
        answer: String(payload.text),
        heard: {
          ...state.heard,
          [payload.direct ? "owner" : "customer"]: String(payload.text),
        },
      };
    case "dns.cache.flushed":
      return { ...state, cache: [] };
    case "dns.record.changed":
      return {
        ...state,
        records: {
          ...state.records,
          [String(payload.host)]: {
            ip: String(payload.ip),
            ttl: Number(payload.ttl),
          },
        },
      };
    case "dns.authority.changed":
      return { ...state, authorityUp: payload.up === true };
    case "dns.clock.moved": {
      const clock = state.clock + Number(payload.seconds);
      return {
        ...state,
        clock,
        cache: state.cache.filter(({ expires }) => expires > clock),
      };
    }
    default:
      return state;
  }
}

/** The parts of a dig report that matter here. */
function digReport({
  name,
  status,
  flags,
  answer,
  authority,
  server,
}: {
  name: string;
  status: string;
  flags: string;
  answer?: readonly [ttl: number, ip: string];
  authority?: number;
  server: string;
}) {
  return [
    `;; ->>HEADER<<- opcode: QUERY, status: ${status}`,
    `;; flags: ${flags}; QUERY: 1, ANSWER: ${answer ? 1 : 0}, AUTHORITY: ${authority === undefined ? 0 : 1}`,
    "",
    ";; QUESTION SECTION:",
    `;${name}\t\tIN\tA`,
    ...(answer
      ? ["", ";; ANSWER SECTION:", `${name}\t${answer[0]}\tIN\tA\t${answer[1]}`]
      : []),
    ...(authority === undefined
      ? []
      : [
          "",
          ";; AUTHORITY SECTION:",
          `${ZONE}.\t${authority}\tIN\tSOA\tns1.example.com. admin.example.com. 1 7200 3600 1209600 ${NEGATIVE_TTL}`,
        ]),
    "",
    `;; SERVER: ${server}`,
  ].join("\n");
}

export const runDns = createRunner<DnsState>("dns", {
  dig: ({ args, state }) => {
    const log = recorder(state, applyDnsEvent);
    const at = args.find((arg) => arg.startsWith("@"));
    const rest = args.filter((arg) => arg !== at);
    const name = (rest[0] ?? "").toLowerCase().replace(/\.$/, "");
    const unknown = rest.slice(1).find((arg) => arg.toUpperCase() !== "A");
    if (unknown || name.startsWith("+") || name.startsWith("-"))
      return log.fail(
        "dns.unsupported_option",
        `Bài chỉ tra bản ghi A. Phần "${unknown ?? name}" bị bỏ ngoài.`,
      );
    const host = new RegExp(
      `^([a-z0-9-]+)\\.${ZONE.replace(".", "\\.")}$`,
    ).exec(name)?.[1];
    if (!host)
      return log.fail(
        "dns.unsupported_name",
        `Bài chỉ có miền ${ZONE}, ví dụ dig www.${ZONE}.`,
      );
    const fqdn = `${name}.`;
    const direct = at === `@${SERVERS.authority.name}`;
    if (at && !direct && at !== `@${RESOLVER}`)
      return log.fail(
        "dns.unsupported_server",
        `Bài chỉ hỏi được @${RESOLVER} hoặc @${SERVERS.authority.name}.`,
      );

    if (direct) {
      log.emit("dns.authority.queried", { name: fqdn });
      if (!state.authorityUp)
        return log.fail(
          "dns.no_server",
          ";; no servers could be reached. Máy chủ của tên miền không trả lời.",
          `;; communications error to ${SERVERS.authority.name}#53: timed out`,
        );
      const record = state.records[host];
      log.emit("dns.answer.received", {
        text: record?.ip ?? "NXDOMAIN",
        direct: true,
      });
      return log.done(
        digReport({
          name: fqdn,
          status: record ? "NOERROR" : "NXDOMAIN",
          flags: "qr aa rd",
          ...(record
            ? { answer: [record.ttl, record.ip] as const }
            : { authority: NEGATIVE_TTL }),
          server: `${SERVERS.authority.name}#53`,
        }),
      );
    }

    log.emit("dns.query.sent", { name: fqdn });
    let hit = cached(log.state, fqdn);
    if (hit)
      log.emit("dns.cache.hit", {
        name: fqdn,
        left: hit.expires - log.state.clock,
      });
    else {
      // Start at the closest zone whose name server is still remembered.
      const known = cached(log.state, `${ZONE}.`, "NS")
        ? 2
        : cached(log.state, "com.", "NS")
          ? 1
          : 0;
      log.emit("dns.cache.missed", { name: fqdn, from: known });
      if (known < 1) {
        log.emit("dns.server.referred", { server: "root", name: fqdn });
        log.emit("dns.cache.stored", {
          name: "com.",
          type: "NS",
          value: SERVERS.tld.name,
          ttl: DELEGATION_TTL,
        });
      }
      if (known < 2) {
        log.emit("dns.server.referred", { server: "tld", name: fqdn });
        log.emit("dns.cache.stored", {
          name: `${ZONE}.`,
          type: "NS",
          value: SERVERS.authority.name,
          ttl: DELEGATION_TTL,
        });
      }
      if (!log.state.authorityUp) {
        log.emit("dns.server.silent", { server: "authority", name: fqdn });
        log.emit("dns.answer.received", { text: "SERVFAIL" });
        return log.done(
          digReport({
            name: fqdn,
            status: "SERVFAIL",
            flags: "qr rd ra",
            server: `${RESOLVER}#53(${RESOLVER}) (UDP)`,
          }),
        );
      }
      const record = log.state.records[host];
      log.emit("dns.server.answered", {
        server: "authority",
        name: fqdn,
        text: record?.ip ?? "NXDOMAIN",
      });
      log.emit("dns.cache.stored", {
        name: fqdn,
        type: record ? "A" : "NXDOMAIN",
        value: record?.ip ?? "không có tên này",
        ttl: record?.ttl ?? NEGATIVE_TTL,
      });
      hit = cached(log.state, fqdn);
    }
    if (!hit) return log.fail("dns.invalid_state", "Bộ nhớ đệm trống bất ngờ.");
    const left = hit.expires - log.state.clock;
    const found = hit.type === "A";
    log.emit("dns.answer.received", { text: found ? hit.value : "NXDOMAIN" });
    return log.done(
      digReport({
        name: fqdn,
        status: found ? "NOERROR" : "NXDOMAIN",
        flags: "qr rd ra",
        ...(found
          ? { answer: [left, hit.value] as const }
          : { authority: left }),
        server: `${RESOLVER}#53(${RESOLVER}) (UDP)`,
      }),
    );
  },
  rndc: ({ args, state }) => {
    const log = recorder(state, applyDnsEvent);
    if (args.join(" ") === "flush") {
      log.emit("dns.cache.flushed");
      return log.done();
    }
    if (args.join(" ") === "dumpdb -cache")
      return log.done(
        columns(
          state.cache.map(({ name, type, value, expires }) => [
            name,
            String(expires - state.clock),
            type === "NXDOMAIN" ? "\\-A" : type,
            type === "NXDOMAIN" ? ";-$NXDOMAIN" : value,
          ]),
        ),
      );
    return log.fail(
      "dns.invalid_arguments",
      "Bài hỗ trợ rndc flush để xóa bộ nhớ đệm và rndc dumpdb -cache để xem nó.",
    );
  },
  zone: ({ args, state }) => {
    const log = recorder(state, applyDnsEvent);
    const [verb, host = "", ip = "", ttlText, ...extra] = args;
    const ttl =
      ttlText === undefined
        ? (state.records[host]?.ttl ?? 300)
        : /^\d{1,5}$/.test(ttlText)
          ? Number(ttlText)
          : NaN;
    if (
      verb !== "set" ||
      extra.length ||
      !/^[a-z0-9-]{1,20}$/.test(host) ||
      !/^203\.0\.113\.(\d|[1-9]\d|1\d\d|2[0-4]\d|25[0-4])$/.test(ip) ||
      !(ttl <= 86400)
    )
      return log.fail(
        "dns.invalid_arguments",
        "Viết zone set <tên> <IP> [TTL], ví dụ zone set www 203.0.113.20 60. IP trong bài bắt đầu bằng 203.0.113.",
      );
    log.emit("dns.record.changed", { host, ip, ttl });
    return log.done(`${host}.${ZONE}.  ${ttl}  IN  A  ${ip}`);
  },
  ns1: ({ args, state }) => {
    const log = recorder(state, applyDnsEvent);
    const up = args[0] === "start";
    if (args.length !== 1 || (!up && args[0] !== "stop"))
      return log.fail(
        "dns.invalid_arguments",
        "Dùng ns1 stop hoặc ns1 start để tắt, bật máy chủ của tên miền.",
      );
    if (up !== state.authorityUp) log.emit("dns.authority.changed", { up });
    return log.done(up ? "ns1 đang chạy." : "ns1 đã tắt.");
  },
  wait: ({ args, state }) => {
    const log = recorder(state, applyDnsEvent);
    const match = /^(\d{1,3})(s|m|h)$/.exec(args[0] ?? "");
    const seconds = match
      ? Number(match[1]) * { s: 1, m: 60, h: 3600 }[match[2] as "s" | "m" | "h"]
      : 0;
    if (!seconds || args.length !== 1)
      return log.fail(
        "dns.invalid_arguments",
        "Nhập thời gian như wait 60s, wait 5m hoặc wait 48h.",
      );
    log.emit("dns.clock.moved", { seconds });
    return log.done(`Đã qua ${args[0]}.`);
  },
});
