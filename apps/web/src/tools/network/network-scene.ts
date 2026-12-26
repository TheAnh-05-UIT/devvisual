import { narrateRun, readOnlyCommand } from "../../visualization/moment";
import type { Scene, SceneFlow, SceneNode } from "../../visualization/scene";
import type { Moment } from "../../visualization/tool-module";
import { HTTP_RESPONSES, type NetworkState } from "./network-request";

type Step = Readonly<{
  from: "browser" | "dns" | "server";
  to: "browser" | "dns" | "server";
  label: string;
  text: string;
}>;

function stepOf(type: string, state: NetworkState): Step | null {
  switch (type) {
    case "network.dns.queried":
      return {
        from: "browser",
        to: "dns",
        label: `A? ${state.hostname}`,
        text: `Trình duyệt chỉ biết tên ${state.hostname}. Nó hỏi máy chủ DNS địa chỉ IPv4 của tên này.`,
      };
    case "network.dns.resolved":
      return {
        from: "dns",
        to: "browser",
        label: `A ${state.address}`,
        text: `Bản ghi A cho biết ${state.hostname} ở địa chỉ ${state.address}. Giờ trình duyệt mới biết phải kết nối tới đâu.`,
      };
    case "network.dns.nxdomain":
      return {
        from: "dns",
        to: "browser",
        label: "NXDOMAIN",
        text: `Tên ${state.hostname} không tồn tại. Không có địa chỉ nên TCP và HTTP không thể bắt đầu.`,
      };
    case "network.tcp.syn":
      return {
        from: "browser",
        to: "server",
        label: "SYN",
        text: `Trình duyệt xin mở kết nối TCP tới cổng ${state.port}. Chưa có dữ liệu HTTP nào được gửi.`,
      };
    case "network.tcp.synack":
      return {
        from: "server",
        to: "browser",
        label: "SYN-ACK",
        text: "Máy chủ đồng ý và xin xác nhận chiều ngược lại.",
      };
    case "network.tcp.ack":
      return {
        from: "browser",
        to: "server",
        label: "ACK",
        text: "Hai phía đã xác nhận xong. Kết nối TCP sẵn sàng mang dữ liệu.",
      };
    case "network.tcp.refused":
      return {
        from: "server",
        to: "browser",
        label: "RST",
        text: `Máy chủ nhận được gói, nhưng không chương trình nào nghe ở cổng ${state.port} nên nó từ chối ngay.`,
      };
    case "network.http.requested":
      return {
        from: "browser",
        to: "server",
        label: `GET ${state.path}`,
        text: `Yêu cầu HTTP xin tài nguyên ${state.path}, đi bên trong kết nối TCP vừa mở.`,
      };
    case "network.http.responded":
      return {
        from: "server",
        to: "browser",
        label: String(state.http),
        text:
          state.http === 404
            ? `Máy chủ nhận được yêu cầu nhưng không có ${state.path}. Lỗi 404 chứng tỏ DNS và TCP đều đã thành công.`
            : "Máy chủ tìm thấy tài nguyên và trả nội dung về trình duyệt.",
      };
    default:
      return null;
  }
}

export function networkScene(moment: Moment<NetworkState>): Scene {
  const { state, event } = moment;
  const step = event ? stepOf(event.type, state) : null;
  const tcpText = {
    idle: "Chờ kết nối",
    syn: "Nhận SYN",
    "syn-ack": "Đã gửi SYN-ACK",
    established: `Nghe ở cổng ${state.port}`,
    refused: `Từ chối cổng ${state.port}`,
  }[state.tcp];
  const answered = typeof state.http === "number" ? state.http : null;
  const nodes: SceneNode[] = [
    {
      id: "browser",
      icon: "browser",
      title: "Trình duyệt",
      status: answered
        ? HTTP_RESPONSES[answered]
        : state.dns === "nxdomain"
          ? "Không tìm được tên"
          : state.tcp === "refused"
            ? "Bị từ chối kết nối"
            : state.address
              ? `Biết ${state.address}`
              : state.hostname
                ? "Đang hỏi địa chỉ"
                : "Chưa gửi gì",
      tone:
        state.dns === "nxdomain" || state.tcp === "refused"
          ? "error"
          : answered === 200
            ? "ok"
            : answered === 404
              ? "warn"
              : state.hostname
                ? "active"
                : "neutral",
      lane: 0,
      explanation:
        "Trình duyệt tra tên, mở kết nối rồi mới gửi yêu cầu. Bước sau cần kết quả của bước trước.",
      facts: [
        ["Tên đang tìm", state.hostname ?? "Chưa có"],
        ["Địa chỉ đã biết", state.address ?? "Chưa có"],
      ],
      actions: [
        {
          label: "Mở trang có thật",
          command: "request http://learn.test/",
        },
        {
          label: "Mở tên không tồn tại",
          command: "request http://missing.test/",
        },
        {
          label: "Gõ nhầm cổng",
          command: "request http://learn.test:8080/",
        },
      ],
    },
    {
      id: "dns",
      icon: "network",
      title: "Máy chủ DNS",
      status:
        state.dns === "resolved"
          ? "Đã trả địa chỉ"
          : state.dns === "nxdomain"
            ? "Trả NXDOMAIN"
            : state.dns === "queried"
              ? "Đang tra tên"
              : "Chờ câu hỏi",
      tone:
        state.dns === "resolved"
          ? "ok"
          : state.dns === "nxdomain"
            ? "error"
            : state.dns === "queried"
              ? "active"
              : "neutral",
      lane: 1,
      explanation:
        "DNS đổi tên miền thành địa chỉ IP. Nó không chuyển tiếp yêu cầu HTTP và không biết trang web có tồn tại hay không.",
      facts: [["Bản ghi A", "learn.test → 192.0.2.10"]],
    },
    {
      id: "server",
      icon: "server",
      title: "Máy chủ web",
      status:
        answered !== null
          ? `Đã trả ${answered}`
          : state.http === "requested"
            ? `Nhận GET ${state.path}`
            : tcpText,
      tone:
        state.tcp === "idle"
          ? "neutral"
          : state.tcp === "refused"
            ? "error"
            : answered === 404
              ? "warn"
              : answered === 200 || state.tcp === "established"
                ? "ok"
                : "active",
      lane: 1,
      explanation:
        "Máy chủ chỉ thấy yêu cầu sau khi bắt tay TCP xong. Mã 404 đến từ chính máy chủ này, nên đường mạng vẫn thông.",
      facts: [
        ["Địa chỉ", "192.0.2.10"],
        ["Cổng", "80"],
      ],
    },
  ];
  const [name, url] = readOnlyCommand(moment);
  const flows: SceneFlow[] = step
    ? [
        {
          path: [step.from, step.to],
          label: step.label,
          outcome: "delivered",
          description: step.text,
        },
      ]
    : [];
  return {
    layout: "lanes",
    cardWidth: 170,
    lanes: ["Máy của bạn", "Trên mạng"],
    nodes,
    edges: [
      {
        id: "dns",
        from: "browser",
        to: "dns",
        label: "DNS",
        dashed: true,
        tone:
          state.dns === "nxdomain"
            ? "error"
            : state.dns === "idle"
              ? "off"
              : "ok",
        description: "Trình duyệt hỏi tên miền qua DNS.",
      },
      {
        id: "tcp",
        from: "browser",
        to: "server",
        label: state.tcp === "established" ? "TCP đã nối" : "TCP",
        dashed: state.tcp !== "established",
        tone:
          state.tcp === "established"
            ? "ok"
            : state.tcp === "refused"
              ? "error"
              : state.tcp === "idle"
                ? "off"
                : "active",
        description:
          state.tcp === "established"
            ? "Trình duyệt và máy chủ web đã có kết nối TCP."
            : "Trình duyệt và máy chủ web chưa có kết nối TCP hoàn chỉnh.",
      },
    ],
    flows,
    narration:
      step?.text ??
      (name === "request" && url && moment.run?.result.status === "failed"
        ? `${moment.run.result.error.message} Không có gói tin nào được gửi.`
        : narrateRun(
            moment,
            "Chạy request http://learn.test/ để theo từng gói tin từ DNS, TCP đến HTTP.",
          )),
  };
}
