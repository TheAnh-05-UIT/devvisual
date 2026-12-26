import { narrateRun } from "../../visualization/moment";
import type { Scene, SceneFlow, SceneNode } from "../../visualization/scene";
import type { Moment } from "../../visualization/tool-module";
import { FAIL_TIMEOUT, isSkipped, type HttpsState } from "./https-state";

type Step = Readonly<{ text: string; flow?: SceneFlow }>;

const move = (
  from: string,
  to: string,
  label: string,
  text: string,
  outcome: SceneFlow["outcome"] = "delivered",
): Step => ({
  text,
  flow: { path: [from, to], label, outcome, description: text },
});

function stepOf({ event, state }: Moment<HttpsState>): Step | null {
  if (!event) return null;
  const { name, status, port, seconds, expired } = event.payload;
  switch (event.type) {
    case "https.tcp.opened":
      return move(
        "client",
        "nginx",
        `TCP :${port}`,
        `Kết nối TCP tới cổng ${port} đã mở. ${port === 443 ? "Đường này chưa mã hóa, nên việc tiếp theo là bắt tay TLS." : "Cổng 80 không mã hóa."}`,
      );
    case "https.tls.hello":
      return move(
        "client",
        "nginx",
        "ClientHello",
        "Trình duyệt gửi các thuật toán nó hỗ trợ, tên shop.test và một nửa bí mật để hai bên cùng tạo khóa.",
      );
    case "https.tls.certificate":
      return move(
        "nginx",
        "client",
        expired ? "chứng chỉ hết hạn" : "chứng chỉ",
        expired
          ? "Máy chủ gửi chứng chỉ, nhưng ngày hết hạn đã qua."
          : "Máy chủ gửi nửa bí mật của mình và chứng chỉ, chứng minh nó đúng là shop.test. Từ đây dữ liệu bắt tay đã được mã hóa.",
      );
    case "https.tls.rejected":
      return {
        text: "Trình duyệt không tin chứng chỉ nên ngắt. Yêu cầu HTTP chưa hề được gửi, nên log ứng dụng sẽ không có gì.",
      };
    case "https.tls.finished":
      return move(
        "client",
        "nginx",
        "Finished",
        state.certificate === "expired"
          ? "Bạn dùng -k nên curl bỏ qua kiểm tra chứng chỉ. Kênh vẫn mã hóa, nhưng không chắc bên kia là ai."
          : "Hai bên có cùng khóa. Người đứng giữa vẫn thấy có kết nối, nhưng không đọc được nội dung.",
      );
    case "https.request.sent":
      return move(
        "client",
        "nginx",
        "GET /",
        "Yêu cầu HTTP đi trong kênh đã mã hóa. nginx giải mã rồi chọn một backend.",
      );
    case "https.backend.tried":
      return {
        text: `Đến lượt ${name}. nginx chia lần lượt từng backend, gọi là round robin.`,
        flow: {
          path: ["nginx", String(name)],
          label: "GET /",
          outcome: state.backends.find((item) => item.name === name)?.up
            ? "delivered"
            : "blocked",
          description: `nginx gửi yêu cầu tới ${name}.`,
        },
      };
    case "https.backend.failed":
      return {
        text: `${name} không kết nối được: container đã tắt nên địa chỉ của nó không còn trên mạng. nginx bỏ qua nó trong ${FAIL_TIMEOUT} giây và thử backend kế tiếp. Người dùng không thấy lỗi.`,
      };
    case "https.backend.exhausted":
      return {
        text: `Cả ba backend đều đang bị bỏ qua, nên nginx không thử ai. Log ghi "no live upstreams", và nó thử lại sau khi hết ${FAIL_TIMEOUT} giây.`,
      };
    case "https.backend.answered":
      return move(
        String(name),
        "nginx",
        "200",
        `${name} trả nội dung về cho nginx.`,
      );
    case "https.response.sent":
      return move(
        "nginx",
        "client",
        String(status).slice(0, 3),
        status === "200 OK"
          ? "nginx mã hóa và gửi trả. Trình duyệt chỉ biết shop.test, không biết backend nào đã phục vụ."
          : String(status).startsWith("301")
            ? "nginx không phục vụ qua HTTP thường. Nó bảo trình duyệt sang https://."
            : "502 đến từ nginx: nó vẫn chạy, nhưng phía sau không ai trả lời.",
        "delivered",
      );
    case "https.backend.stopped":
      return {
        text: `${name} đã tắt, nhưng nginx chưa biết. Nó chỉ phát hiện khi gửi yêu cầu tới và thất bại.`,
      };
    case "https.backend.started":
      return {
        text: `${name} chạy lại. Nếu đang bị bỏ qua, nó phải chờ hết ${FAIL_TIMEOUT} giây mới nhận yêu cầu.`,
      };
    case "https.certificate.expired":
      return {
        text: "Chứng chỉ vừa hết hạn. Ứng dụng phía sau vẫn khỏe, nhưng hãy thử curl xem.",
      };
    case "https.certificate.renewed":
      return {
        text: "Tệp chứng chỉ trên đĩa đã mới, nhưng nginx đọc tệp này lúc khởi động nên vẫn đang dùng bản cũ trong bộ nhớ.",
      };
    case "https.nginx.reloaded":
      return {
        text:
          state.certificate === "valid"
            ? "nginx đọc lại cấu hình và chứng chỉ mà không ngắt kết nối đang mở. Các dấu lỗi của backend cũng được xóa."
            : "nginx đọc lại cấu hình, nhưng tệp chứng chỉ trên đĩa vẫn là bản hết hạn.",
      };
    case "https.clock.moved":
      return { text: `${seconds} giây trôi qua.` };
    default:
      return null;
  }
}

export function httpsScene(moment: Moment<HttpsState>): Scene {
  const { state } = moment;
  const step = stepOf(moment);
  const secure = state.tls === "secure";
  const nodes: SceneNode[] = [
    {
      id: "client",
      icon: "browser",
      title: "Trình duyệt",
      status:
        state.tls === "rejected"
          ? "Từ chối chứng chỉ"
          : (state.answer ?? (secure ? "Kênh đã mã hóa" : "Chưa gửi gì")),
      tone:
        state.tls === "rejected" || state.answer?.startsWith("502")
          ? "error"
          : state.answer
            ? "ok"
            : secure
              ? "active"
              : "neutral",
      lane: 0,
      row: 1,
      explanation:
        "Trình duyệt kiểm tra chứng chỉ trước khi gửi bất cứ thứ gì. Nó chỉ nói chuyện với nginx.",
      actions: [
        { label: "Mở trang", command: "curl https://shop.test/" },
        { label: "Bỏ qua chứng chỉ", command: "curl -k https://shop.test/" },
      ],
    },
    {
      id: "nginx",
      icon: "server",
      title: "nginx",
      status:
        state.certificate === "valid"
          ? "Chứng chỉ hợp lệ"
          : state.certificateFile === "valid"
            ? "Chưa nạp bản mới"
            : "Chứng chỉ hết hạn",
      tone: state.certificate === "expired" ? "warn" : "ok",
      lane: 1,
      row: 1,
      tags: ["TLS + chia tải"],
      explanation:
        "nginx đứng trước mọi backend: giữ chứng chỉ, giải mã và chọn nơi xử lý. Vì vậy chính nó cũng có thể là điểm hỏng duy nhất.",
      facts: [
        ["Cách chia", "round robin"],
        [
          "Chứng chỉ trên đĩa",
          state.certificateFile === "valid" ? "Còn hạn" : "Hết hạn",
        ],
        ["max_fails", "1"],
        ["fail_timeout", `${FAIL_TIMEOUT}s`],
      ],
      actions: [
        state.certificate === "expired"
          ? state.certificateFile === "valid"
            ? { label: "Nạp lại nginx", command: "nginx -s reload" }
            : { label: "Gia hạn chứng chỉ", command: "certbot renew" }
          : { label: "Cho chứng chỉ hết hạn", command: "cert expire" },
        { label: "Chờ 10 giây", command: "wait 10s" },
        { label: "Xem log lỗi", command: "docker logs nginx" },
      ],
    },
    ...state.backends.map((backend, index): SceneNode => {
      const skipped = isSkipped(state, backend);
      return {
        id: backend.name,
        icon: "container",
        title: backend.name,
        status: !backend.up
          ? "Đã tắt"
          : skipped
            ? "Đang bị bỏ qua"
            : "Đang chạy",
        tone: !backend.up ? "off" : skipped ? "warn" : "ok",
        lane: 2,
        row: index,
        tags: [
          `đã phục vụ ${backend.served}`,
          ...(skipped ? [`còn ${backend.skippedUntil - state.clock}s`] : []),
        ],
        explanation: skipped
          ? "nginx vừa thất bại với backend này nên tạm không gửi tới, kể cả khi nó đã chạy lại."
          : backend.up
            ? "Backend nhận HTTP thường từ nginx, không phải tự lo TLS."
            : "Backend đã tắt. Yêu cầu tới đây sẽ không kết nối được.",
        actions: [
          backend.up
            ? {
                label: `Tắt ${backend.name}`,
                command: `docker stop ${backend.name}`,
              }
            : {
                label: `Bật ${backend.name}`,
                command: `docker start ${backend.name}`,
              },
        ],
      };
    }),
  ];
  return {
    layout: "lanes",
    cardWidth: 190,
    lanes: ["Người dùng", "Cửa vào", "Backend"],
    nodes,
    edges: [
      {
        id: "public",
        from: "client",
        to: "nginx",
        label: secure ? "TLS" : undefined,
        dashed: !secure,
        tone: secure ? "ok" : state.tls === "rejected" ? "error" : undefined,
        description: secure
          ? "Trình duyệt và nginx có kênh TLS đã mã hóa."
          : "Trình duyệt và nginx chưa có kênh TLS.",
      },
      ...state.backends.map((backend) => ({
        id: `to-${backend.name}`,
        from: "nginx",
        to: backend.name,
        dashed: !backend.up || isSkipped(state, backend),
        tone: backend.up ? undefined : ("off" as const),
        description: backend.up
          ? `nginx có thể gửi yêu cầu tới ${backend.name}.`
          : `${backend.name} không nhận kết nối.`,
      })),
    ],
    flows: step?.flow ? [step.flow] : [],
    narration:
      step?.text ??
      narrateRun(
        moment,
        "Chạy curl https://shop.test/ để theo từng bước bắt tay TLS và xem backend nào phục vụ.",
      ),
  };
}
