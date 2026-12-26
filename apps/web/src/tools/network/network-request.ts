import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
} from "@devvisual/simulation-core";

const DOCUMENTATION_ADDRESS = "192.0.2.10";
const HTTP_PORT = 80;
const DESTINATIONS = new Map<
  string,
  Readonly<{
    hostname: string;
    path: string;
    status: 200 | 404 | null;
    /** Nothing listens here, so the machine refuses the connection. */
    closedPort?: number;
  }>
>([
  ["http://learn.test/", { hostname: "learn.test", path: "/", status: 200 }],
  [
    "http://learn.test/missing",
    { hostname: "learn.test", path: "/missing", status: 404 },
  ],
  [
    "http://missing.test/",
    { hostname: "missing.test", path: "/", status: null },
  ],
  [
    "http://learn.test:8080/",
    { hostname: "learn.test", path: "/", status: 200, closedPort: 8080 },
  ],
]);

export type NetworkState = Readonly<{
  hostname: string | null;
  dns: "idle" | "queried" | "resolved" | "nxdomain";
  address: string | null;
  tcp: "idle" | "syn" | "syn-ack" | "established" | "refused";
  port: number | null;
  http: "idle" | "requested" | 200 | 404;
  path: string | null;
}>;

export const initialNetworkState: NetworkState = Object.freeze({
  hostname: null,
  dns: "idle",
  address: null,
  tcp: "idle",
  port: null,
  http: "idle",
  path: null,
});

/** A good request, a wrong name, a closed port, a wrong path, and the good one again. */
export const NETWORK_REQUEST_EXAMPLES = [
  "request http://learn.test/",
  "request http://missing.test/",
  "request http://learn.test:8080/",
  "request http://learn.test/missing",
  "request http://learn.test/",
];

export const HTTP_RESPONSES = {
  200: "200 OK",
  404: "404 Not Found",
} as const;

export function applyNetworkEvent(
  state: NetworkState,
  event: DomainEvent,
): NetworkState {
  const { hostname, address, port, path, status } = event.payload;
  switch (event.type) {
    case "network.dns.queried":
      return typeof hostname === "string"
        ? { ...initialNetworkState, hostname, dns: "queried" }
        : state;
    case "network.dns.resolved":
      return typeof address === "string"
        ? { ...state, address, dns: "resolved" }
        : state;
    case "network.dns.nxdomain":
      return { ...state, dns: "nxdomain" };
    case "network.tcp.syn":
      return typeof port === "number" ? { ...state, port, tcp: "syn" } : state;
    case "network.tcp.synack":
      return { ...state, tcp: "syn-ack" };
    case "network.tcp.ack":
      return { ...state, tcp: "established" };
    case "network.tcp.refused":
      return { ...state, tcp: "refused" };
    case "network.http.requested":
      return typeof path === "string"
        ? { ...state, path, http: "requested" }
        : state;
    case "network.http.responded":
      return status === 200 || status === 404
        ? { ...state, http: status }
        : state;
    default:
      return state;
  }
}

const request: CommandHandler<NetworkState> = ({ args, state }) => {
  const destination =
    args.length === 1 ? DESTINATIONS.get(args[0] ?? "") : undefined;
  if (!destination) {
    return {
      status: "failed",
      code:
        args.length === 1
          ? "network.unsupported_destination"
          : "network.invalid_arguments",
      message:
        args.length === 1
          ? "Bài này chỉ hỗ trợ bốn địa chỉ trong các lệnh mẫu."
          : "Nhập request cùng một địa chỉ mẫu, ví dụ request http://learn.test/.",
      nextState: state,
      events: [],
      output: { stdout: "", stderr: "" },
    };
  }
  const { hostname, path, status, closedPort } = destination;
  const query = { type: "network.dns.queried", payload: { hostname } };
  if (status === null) {
    const events: readonly DomainEvent[] = [
      query,
      { type: "network.dns.nxdomain", payload: {} },
    ];
    return {
      status: "failed",
      code: "network.nxdomain",
      message:
        "NXDOMAIN: Tên miền missing.test không tồn tại trong mô hình DNS.",
      nextState: events.reduce(applyNetworkEvent, state),
      events,
      output: { stdout: "", stderr: "" },
    };
  }

  const resolved = {
    type: "network.dns.resolved",
    payload: { address: DOCUMENTATION_ADDRESS },
  };
  if (closedPort) {
    const events: readonly DomainEvent[] = [
      query,
      resolved,
      { type: "network.tcp.syn", payload: { port: closedPort } },
      { type: "network.tcp.refused", payload: {} },
    ];
    return {
      status: "failed",
      code: "network.connection_refused",
      message: `Connection refused: Máy ${DOCUMENTATION_ADDRESS} có thật, nhưng không chương trình nào nghe ở cổng ${closedPort}.`,
      nextState: events.reduce(applyNetworkEvent, state),
      events,
      output: { stdout: "", stderr: "" },
    };
  }

  const events: readonly DomainEvent[] = [
    query,
    resolved,
    { type: "network.tcp.syn", payload: { port: HTTP_PORT } },
    { type: "network.tcp.synack", payload: {} },
    { type: "network.tcp.ack", payload: {} },
    { type: "network.http.requested", payload: { path } },
    { type: "network.http.responded", payload: { status } },
  ];
  return {
    status: "succeeded",
    nextState: events.reduce(applyNetworkEvent, state),
    events,
    output: { stdout: `HTTP ${HTTP_RESPONSES[status]}`, stderr: "" },
  };
};

const registry = createCommandRegistry([{ name: "request", handler: request }]);

export function runNetworkCommand(
  state: NetworkState,
  commandLine: string,
  context: ExecutionContext,
) {
  return executeCommand({ registry, state, commandLine, context });
}
