import { defineLab, defineTool } from "../../visualization/tool-module";
import type { NetworkGuide } from "../../learning/network-guide";
import { canCompleteNetworkStep } from "./network-guide-progress";
import {
  applyNetworkEvent,
  initialNetworkState,
  NETWORK_REQUEST_EXAMPLES,
  runNetworkCommand,
  type NetworkState,
} from "./network-request";
import { summarizeNetworkState } from "./network-request-display";
import { NetworkRequestStateView } from "./NetworkRequestStateView";
import { networkScene } from "./network-scene";
import { networkStory } from "./network-story";

const EVENT_LABELS: Readonly<Partial<Record<string, string>>> = {
  "network.dns.queried": "Tra bản ghi A",
  "network.dns.resolved": "DNS trả địa chỉ IPv4",
  "network.dns.nxdomain": "DNS trả NXDOMAIN",
  "network.tcp.syn": "Máy khách gửi SYN",
  "network.tcp.synack": "Máy chủ gửi SYN-ACK",
  "network.tcp.ack": "Máy khách gửi ACK",
  "network.tcp.refused": "Máy chủ từ chối kết nối",
  "network.http.requested": "Máy khách gửi HTTP GET",
  "network.http.responded": "Máy chủ trả phản hồi HTTP",
};

export default defineTool({
  id: "network",
  title: "Mạng máy tính",
  order: 4,
  labs: [
    defineLab<NetworkState>({
      id: "network-request",
      title: "Từ DNS đến HTTP",
      topic: "Mạng máy tính · DNS, TCP và HTTP",
      description:
        "Theo dõi một yêu cầu GET qua ba bước: tra tên DNS, mở kết nối TCP và nhận phản hồi HTTP.",
      story: networkStory,
      examples: NETWORK_REQUEST_EXAMPLES,
      initialState: initialNetworkState,
      execute: (state, command, number) =>
        runNetworkCommand(state, command, {
          executionId: `network-${number}`,
          occurredAt: "2000-01-01T00:00:00.000Z",
        }),
      project: (state, event) => ({
        state: applyNetworkEvent(state, event),
        caption: EVENT_LABELS[event.type] ?? event.type,
      }),
      summarize: summarizeNetworkState,
      scene: networkScene,
      StateView: NetworkRequestStateView,
      advanceGuide: (guide, completed, _command, result) =>
        canCompleteNetworkStep(
          (guide as NetworkGuide).steps[completed]?.check,
          result,
        )
          ? completed + 1
          : completed,
      lesson: {
        problem:
          "Trang web không mở được. Lỗi có thể nằm ở tên miền, ở kết nối hoặc ở chính ứng dụng, và mỗi chỗ cần một cách sửa khác nhau.",
        observe:
          "Mỗi gói tin chạy trên sơ đồ là một bước. Để ý gói HTTP chỉ xuất hiện sau khi đường TCP đã liền nét.",
        steps: [
          "Chạy request http://learn.test/. Chọn bước DNS trả địa chỉ IPv4 để xem bản ghi A của learn.test chứa địa chỉ 192.0.2.10.",
          "Tiến qua SYN từ máy khách, SYN-ACK từ máy chủ và ACK từ máy khách. Quan sát yêu cầu HTTP chỉ bắt đầu sau khi kết nối TCP được thiết lập trong bài này.",
          "Thử request http://learn.test/missing. Mã HTTP 404 xuất hiện sau khi kết nối đến máy chủ, vì máy chủ không tìm thấy tài nguyên /missing.",
          "Thử request http://learn.test:8080/. Máy chủ trả RST vì không chương trình nào nghe ở cổng 8080. Yêu cầu HTTP chưa hề được gửi.",
          "Thử request http://missing.test/. Phản hồi DNS NXDOMAIN có nghĩa tên miền không tồn tại trong mô hình. Phiên này dừng trước TCP và HTTP.",
        ],
        explanation:
          "Ba lớp nối tiếp nhau. Lỗi NXDOMAIN xảy ra trước khi có kết nối. Lỗi 404 chỉ có thể xảy ra khi DNS và TCP đã thành công. Biết lỗi ở lớp nào giúp bạn kiểm tra đúng chỗ.",
        limits: [
          "Chỉ có bốn địa chỉ mẫu. request là thao tác của bài học, không gửi yêu cầu ra mạng thật.",
          "Bài luôn mở kết nối mới, bỏ qua bộ nhớ đệm DNS, TLS, truyền lại và đóng kết nối.",
          "Máy chủ DNS được vẽ thành một nút. Thực tế trình phân giải có thể phải hỏi nhiều máy chủ.",
        ],
        sources: [
          {
            label: "RFC 1035 §4.1.1 · Mã phản hồi DNS",
            href: "https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1",
          },
          {
            label: "RFC 9293 §3.5 · Thiết lập kết nối TCP",
            href: "https://www.rfc-editor.org/rfc/rfc9293.html#section-3.5",
          },
          {
            label: "RFC 9110 §15 · Mã trạng thái HTTP",
            href: "https://www.rfc-editor.org/rfc/rfc9110.html#section-15",
          },
        ],
        quiz: {
          question:
            "Trình duyệt nhận HTTP 404. Điều nào chắc chắn đúng trong mô hình này?",
          options: [
            "Tên miền không tồn tại",
            "Kết nối TCP tới máy chủ đã thành công",
            "Máy chủ đang tắt",
          ],
          correct: 1,
          explanation:
            "404 là câu trả lời của máy chủ. Muốn nhận được nó, trình duyệt phải tra được tên và kết nối được.",
        },
      },
    }),
  ],
});
