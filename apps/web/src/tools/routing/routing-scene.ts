import { narrateRun } from "../../visualization/moment";
import type { Scene, SceneFlow, SceneNode } from "../../visualization/scene";
import type { Moment } from "../../visualization/tool-module";
import {
  GATEWAY,
  LAPTOP,
  PRINTER,
  PUBLIC,
  SERVER,
  type RoutingState,
} from "./routing-state";

const packet = (
  path: readonly string[],
  label: string,
  text: string,
  outcome: SceneFlow["outcome"] = "delivered",
) => ({ flow: { path, label, outcome, description: text }, text });

function stepOf({ event }: Moment<RoutingState>) {
  if (!event) return null;
  const { ip, target, hop } = event.payload;
  switch (event.type) {
    case "routing.ping.started":
      return {
        text: `Bạn muốn gửi tới ${target}. Trước khi gửi, máy phải tra bảng định tuyến xem đi lối nào.`,
      };
    case "routing.route.missing":
      return {
        text: `${target} không thuộc mạng 192.168.1.0/24, và không có tuyến mặc định. Hệ điều hành báo lỗi ngay, không gói tin nào rời máy.`,
      };
    case "routing.route.chosen":
      return {
        text: event.payload.local
          ? `${target} cùng mạng 192.168.1.0/24 nên gửi thẳng, không cần router.`
          : `${target} nằm ngoài mạng nội bộ. Gói tin phải giao cho cổng ra ${hop}.`,
      };
    case "routing.arp.asked":
      return packet(
        ["laptop", "switch"],
        `Ai có ${ip}?`,
        `Máy biết địa chỉ IP nhưng chưa biết địa chỉ MAC. Nó hỏi cả mạng: ai đang giữ ${ip}?`,
      );
    case "routing.arp.failed":
      return {
        text: `Không ai trả lời cho ${ip}. Địa chỉ đúng mạng nhưng không có máy nào dùng.`,
      };
    case "routing.arp.answered":
      return packet(
        [ip === GATEWAY ? "router" : "printer", "switch", "laptop"],
        "Tôi đây",
        `${ip === GATEWAY ? "Router" : "Máy in"} trả lời kèm địa chỉ MAC. Máy bạn ghi lại để lần sau khỏi hỏi.`,
      );
    case "routing.packet.delivered":
      return packet(
        ["laptop", "switch", "printer"],
        "ICMP",
        "Switch chuyển khung tin theo địa chỉ MAC, thẳng tới máy in. Router không tham gia.",
      );
    case "routing.packet.forwarded":
      return packet(
        ["laptop", "switch", "router"],
        `→ ${SERVER}`,
        `IP đích vẫn là ${SERVER}, nhưng MAC đích là của router. Router nhận để chuyển hộ.`,
      );
    case "routing.packet.dropped":
      return packet(
        ["router", "internet"],
        "DROP",
        "Tường lửa trên router bỏ gói tin và không báo gì. Phía bạn chỉ thấy chờ mãi không có trả lời.",
        "blocked",
      );
    case "routing.nat.created":
      return {
        text: `192.168.1.10 không dùng được trên Internet. Router đổi địa chỉ nguồn thành ${PUBLIC} và ghi vào bảng NAT để còn trả về đúng máy.`,
      };
    case "routing.packet.arrived":
      return packet(
        ["router", "internet", "server"],
        `từ ${PUBLIC}`,
        `Các router trên Internet chuyển tiếp từng chặng. Máy chủ thấy người gửi là ${PUBLIC}, không biết tới máy của bạn.`,
      );
    case "routing.reply.returned":
      return packet(
        ["server", "internet", "router"],
        "trả lời",
        `Câu trả lời gửi về ${PUBLIC}. Router tra bảng NAT để biết nó thuộc về máy nào.`,
      );
    case "routing.reply.received":
      return packet(
        [target === PRINTER ? "printer" : "router", "switch", "laptop"],
        `ttl=${event.payload.ttl}`,
        target === PRINTER
          ? "Máy in trả lời. TTL còn nguyên 64 vì không đi qua router nào."
          : `Router đổi đích về ${LAPTOP} và chuyển vào trong. TTL còn 62 vì gói trả lời đã đi qua hai router.`,
      );
    case "routing.route.removed":
      return {
        text: "Đã xóa tuyến mặc định. Máy vẫn nói chuyện được trong mạng nội bộ, nhưng không biết đường ra Internet.",
      };
    case "routing.route.added":
      return {
        text: `Mọi địa chỉ không khớp tuyến nào khác sẽ giao cho ${GATEWAY}.`,
      };
    case "routing.firewall.changed":
      return {
        text:
          event.payload.policy === "DROP"
            ? "Router giờ bỏ mọi gói tin đi xuyên qua nó. Mạng nội bộ không bị ảnh hưởng vì không đi qua router."
            : "Router lại chuyển tiếp gói tin bình thường.",
      };
    default:
      return null;
  }
}

export function routingScene(moment: Moment<RoutingState>): Scene {
  const { state } = moment;
  const step = stepOf(moment);
  const nodes: SceneNode[] = [
    {
      id: "laptop",
      icon: "terminal",
      title: "Máy của bạn",
      status: LAPTOP,
      tone:
        state.last === "ok"
          ? "ok"
          : state.last === "lost"
            ? "error"
            : state.target
              ? "active"
              : "neutral",
      lane: 0,
      row: 0,
      tags: [state.defaultRoute ? "có default route" : "mất default route"],
      explanation:
        "Máy so địa chỉ đích với bảng định tuyến. Cùng mạng thì gửi thẳng, khác mạng thì giao cho cổng ra.",
      facts: [
        ["Mạng", "192.168.1.0/24"],
        ["Cổng ra", state.defaultRoute ? GATEWAY : "Chưa có"],
        ["Đã biết MAC của", state.neighbours.join(", ") || "Chưa ai"],
      ],
      actions: [
        { label: "Ping máy in", command: `ping ${PRINTER}` },
        { label: "Ping ra Internet", command: `ping ${SERVER}` },
        state.defaultRoute
          ? { label: "Xóa tuyến mặc định", command: "ip route del default" }
          : {
              label: "Thêm lại tuyến",
              command: `ip route add default via ${GATEWAY}`,
            },
      ],
    },
    {
      id: "printer",
      icon: "box",
      title: "Máy in",
      status: PRINTER,
      tone: "neutral",
      lane: 0,
      row: 1,
      explanation:
        "Cùng mạng với máy bạn nên hai bên nói chuyện trực tiếp qua switch.",
    },
    {
      id: "switch",
      icon: "network",
      title: "Switch",
      status: "Nhìn địa chỉ MAC",
      tone: "neutral",
      lane: 1,
      row: 0.5,
      explanation:
        "Switch chỉ chuyển khung tin trong mạng nội bộ theo địa chỉ MAC. Nó không đọc địa chỉ IP.",
    },
    {
      id: "router",
      icon: "server",
      title: "Router",
      status: state.firewall === "DROP" ? "Đang chặn" : "Chuyển tiếp",
      tone:
        state.firewall === "DROP" ? "warn" : state.nat ? "active" : "neutral",
      lane: 2,
      row: 0.5,
      tags: state.nat ? ["đang NAT"] : undefined,
      explanation:
        "Router nối hai mạng, nên có một địa chỉ ở mỗi bên. Nó cũng đổi địa chỉ riêng thành địa chỉ công khai (NAT).",
      facts: [
        ["Phía trong", GATEWAY],
        ["Phía ngoài", PUBLIC],
        ["Bảng NAT", state.nat ?? "Trống"],
      ],
      actions: [
        state.firewall === "DROP"
          ? { label: "Cho đi qua", command: "iptables -P FORWARD ACCEPT" }
          : { label: "Chặn chuyển tiếp", command: "iptables -P FORWARD DROP" },
      ],
    },
    {
      id: "internet",
      icon: "network",
      title: "Internet",
      status: "Nhiều router",
      tone: "neutral",
      lane: 3,
      row: 0.5,
      explanation:
        "Mỗi router chỉ biết chặng kế tiếp. Không máy nào nắm toàn bộ đường đi. Bài vẽ gọn thành một chặng.",
    },
    {
      id: "server",
      icon: "server",
      title: "Máy chủ",
      status: SERVER,
      tone: state.last === "ok" && state.target === SERVER ? "ok" : "neutral",
      lane: 4,
      row: 0.5,
      explanation: `Máy chủ chỉ thấy ${PUBLIC}. Nó không biết phía sau có bao nhiêu máy.`,
    },
  ];
  const blocked = state.firewall === "DROP";
  return {
    layout: "lanes",
    cardWidth: 144,
    groups: [
      {
        id: "lan",
        title: "Mạng nội bộ 192.168.1.0/24",
        tone: "active",
        nodes: ["laptop", "printer", "switch"],
      },
    ],
    nodes,
    edges: [
      {
        id: "a",
        from: "laptop",
        to: "switch",
        description: "Máy của bạn nối vào switch.",
      },
      {
        id: "b",
        from: "printer",
        to: "switch",
        description: "Máy in nối vào switch.",
      },
      {
        id: "c",
        from: "switch",
        to: "router",
        description: "Switch nối tới cổng trong của router.",
      },
      {
        id: "d",
        from: "router",
        to: "internet",
        dashed: blocked,
        tone: blocked ? "warn" : undefined,
        description: blocked
          ? "Router đang chặn mọi gói tin đi ra Internet."
          : "Router nối ra Internet.",
      },
      {
        id: "e",
        from: "internet",
        to: "server",
        description: "Internet dẫn tới máy chủ.",
      },
    ],
    flows: step && "flow" in step ? [step.flow] : [],
    narration:
      step?.text ??
      narrateRun(
        moment,
        `Chạy ping ${PRINTER} rồi ping ${SERVER} để thấy hai đường đi khác nhau.`,
      ),
  };
}
