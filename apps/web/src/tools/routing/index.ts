import { createElement } from "react";
import { StateTable } from "../../visualization/StateTable";
import { defineLab, defineTool } from "../../visualization/tool-module";
import { routingScene } from "./routing-scene";
import {
  applyRoutingEvent,
  GATEWAY,
  initialRouting,
  PRINTER,
  runRouting,
  SERVER,
  type RoutingState,
} from "./routing-state";
import { routingStory } from "./routing-story";

const LABELS: Readonly<Record<string, string>> = {
  "routing.ping.started": "Chuẩn bị gửi",
  "routing.route.missing": "Không có tuyến",
  "routing.route.chosen": "Tra bảng định tuyến",
  "routing.arp.asked": "Hỏi ARP",
  "routing.arp.answered": "Trả lời ARP",
  "routing.arp.failed": "Không ai trả lời ARP",
  "routing.packet.delivered": "Gửi thẳng trong mạng",
  "routing.packet.forwarded": "Giao cho router",
  "routing.packet.dropped": "Tường lửa bỏ gói tin",
  "routing.nat.created": "Đổi địa chỉ nguồn (NAT)",
  "routing.packet.arrived": "Tới máy chủ",
  "routing.reply.returned": "Máy chủ trả lời",
  "routing.reply.received": "Nhận trả lời",
  "routing.route.removed": "Xóa tuyến mặc định",
  "routing.route.added": "Thêm tuyến mặc định",
  "routing.firewall.changed": "Đổi chính sách tường lửa",
};

export default defineTool({
  id: "routing",
  title: "Mạng máy tính",
  order: 4.1,
  labs: [
    defineLab<RoutingState>({
      id: "network-routing",
      title: "Gói tin tìm đường",
      topic: "Mạng máy tính · Định tuyến, ARP, NAT và tường lửa",
      description:
        "Ping một máy cùng mạng và một máy trên Internet, rồi làm hỏng từng chỗ.",
      story: routingStory,
      examples: [
        `ping ${PRINTER}`,
        "ping 192.168.1.99",
        "ip neigh",
        `ping ${SERVER}`,
        "ip route",
        "ip route del default",
        `ping ${SERVER}`,
        `ip route add default via ${GATEWAY}`,
        `ping ${SERVER}`,
        "iptables -P FORWARD DROP",
        `ping ${SERVER}`,
        "iptables -P FORWARD ACCEPT",
        `ping ${SERVER}`,
      ],
      initialState: initialRouting,
      execute: runRouting,
      project: (state, event) => ({
        state: applyRoutingEvent(state, event),
        caption: LABELS[event.type] ?? event.type,
      }),
      summarize: (state) =>
        `${state.defaultRoute ? "Có" : "Không có"} tuyến mặc định, router ${state.firewall === "DROP" ? "đang chặn" : "cho qua"}`,
      scene: routingScene,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: "Những gì quyết định đường đi",
          head: ["Thành phần", "Giá trị"],
          rows: [
            ["Tuyến mặc định", state.defaultRoute ? GATEWAY : "Không có"],
            ["Bảng ARP", state.neighbours.join(", ") || "Trống"],
            ["Hỏi ARP không ai đáp", state.failed.join(", ") || "Không có"],
            ["Tường lửa FORWARD", state.firewall],
            ["Bảng NAT", state.nat ?? "Trống"],
          ],
        }),
      lesson: {
        problem:
          "Máy in trong phòng vẫn in được nhưng web thì không vào được. Wi-Fi vẫn báo đã kết nối. Hỏng ở đâu?",
        observe:
          "So sánh hai lệnh ping. Gói tới máy in quay đầu ở switch, còn gói ra Internet phải qua router.",
        steps: [
          `Chạy ping ${PRINTER}. Lần đầu có bước hỏi ARP, lần thứ hai thì không.`,
          `Chạy ping ${SERVER}. Dừng ở bước NAT và xem địa chỉ nguồn đổi thành gì.`,
          "Chạy ip route del default rồi ping lại cả hai. Máy in vẫn trả lời, Internet thì báo lỗi ngay.",
          `Thêm lại tuyến, chạy iptables -P FORWARD DROP rồi ping ${SERVER}. Lần này không báo lỗi ngay mà hết thời gian chờ. Sửa bằng iptables -P FORWARD ACCEPT.`,
          "Ping một địa chỉ không ai dùng, như 192.168.1.99, rồi chạy ip neigh. Dòng FAILED cho biết câu hỏi ARP không có người trả lời.",
        ],
        explanation:
          "Hai kiểu lỗi nói hai chuyện khác nhau. Báo Network is unreachable tức thì nghĩa là máy bạn không có đường. Chờ rồi mất gói nghĩa là gói đã đi nhưng bị bỏ ở đâu đó.",
        limits: [
          "Ping gửi một gói rồi dừng, còn ping thật trên Linux chạy tới khi bạn bấm Ctrl+C. Kết quả không in thời gian đi về.",
          "Internet được vẽ thành một chặng. Thực tế thường có nhiều router, nên TTL thấp hơn.",
          "Lệnh iptables chạy trên router, dù bạn gõ chung một phiên. Các lệnh đổi cấu hình cần quyền root. Bảng ARP không hết hạn.",
        ],
        sources: [
          {
            label: "RFC 1812 §5.2 · Router chuyển tiếp gói tin",
            href: "https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2",
          },
          {
            label: "RFC 826 · Giao thức ARP",
            href: "https://www.rfc-editor.org/rfc/rfc826.html",
          },
          {
            label: "Linux man-pages · ip-route(8)",
            href: "https://man7.org/linux/man-pages/man8/ip-route.8.html",
          },
          {
            label: "RFC 3022 · NAT truyền thống",
            href: "https://www.rfc-editor.org/rfc/rfc3022.html",
          },
        ],
        quiz: {
          question:
            "Ping máy in được, ping ra Internet báo ngay Network is unreachable. Nên xem gì trước?",
          options: [
            "Tường lửa của máy chủ đích",
            "Tuyến mặc định trên máy của bạn",
            "Dây mạng của máy in",
          ],
          correct: 1,
          explanation:
            "Lỗi xuất hiện ngay nên gói tin chưa rời máy. Máy không biết giao cho ai vì thiếu tuyến mặc định.",
        },
      },
    }),
  ],
});
