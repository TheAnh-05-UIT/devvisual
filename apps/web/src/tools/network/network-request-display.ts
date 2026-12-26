import { HTTP_RESPONSES, type NetworkState } from "./network-request";

const NOT_STARTED = "Chưa bắt đầu";
const TCP_PROGRESS = {
  idle: NOT_STARTED,
  syn: "Máy khách đã gửi SYN",
  "syn-ack": "Máy chủ đã gửi SYN-ACK",
  established: "Đã kết nối",
  refused: "Máy chủ từ chối (RST)",
} as const;

export function networkRows(state: NetworkState) {
  return [
    {
      layer: "DNS",
      detail:
        state.dns === "resolved"
          ? `${state.hostname} → ${state.address}`
          : state.dns === "queried"
            ? `Tra bản ghi A cho ${state.hostname}`
            : state.dns === "nxdomain"
              ? `NXDOMAIN · ${state.hostname}`
              : NOT_STARTED,
    },
    {
      layer: "TCP",
      detail: state.port
        ? `${TCP_PROGRESS[state.tcp]} · cổng ${state.port}`
        : NOT_STARTED,
    },
    {
      layer: "HTTP",
      detail:
        state.http === "idle"
          ? NOT_STARTED
          : state.http === "requested"
            ? `Đã gửi GET ${state.path}`
            : `${HTTP_RESPONSES[state.http]} · GET ${state.path}`,
    },
  ];
}

export function summarizeNetworkState(state: NetworkState) {
  return networkRows(state)
    .map(({ layer, detail }) => `${layer} ${detail}`)
    .join(". ");
}
