import { createElement } from "react";
import { StateTable } from "../../visualization/StateTable";
import { defineLab, defineTool } from "../../visualization/tool-module";
import { httpsStory } from "./https-story";
import { httpsScene } from "./https-scene";
import {
  applyHttpsEvent,
  initialHttps,
  isSkipped,
  runHttps,
  type HttpsState,
} from "./https-state";

const LABELS: Readonly<Record<string, string>> = {
  "https.tcp.opened": "Mở kết nối TCP",
  "https.tls.hello": "ClientHello",
  "https.tls.certificate": "Máy chủ gửi chứng chỉ",
  "https.tls.rejected": "Từ chối chứng chỉ",
  "https.tls.finished": "Bắt tay TLS xong",
  "https.request.sent": "Gửi yêu cầu HTTP",
  "https.backend.tried": "Chọn backend",
  "https.backend.failed": "Backend không trả lời",
  "https.backend.exhausted": "Hết backend để thử",
  "https.backend.answered": "Backend trả lời",
  "https.response.sent": "Trả về trình duyệt",
  "https.backend.stopped": "Tắt backend",
  "https.backend.started": "Bật backend",
  "https.certificate.expired": "Chứng chỉ hết hạn",
  "https.certificate.renewed": "Gia hạn tệp chứng chỉ",
  "https.nginx.reloaded": "Nạp lại nginx",
  "https.clock.moved": "Thời gian trôi",
};

export default defineTool({
  id: "https",
  title: "Mạng máy tính",
  order: 4.2,
  labs: [
    defineLab<HttpsState>({
      id: "https-load-balancer",
      title: "HTTPS và cân bằng tải",
      topic: "Mạng máy tính · TLS, nginx và nhiều backend",
      description:
        "Theo một yêu cầu qua bắt tay TLS và nginx, rồi tắt bớt backend.",
      story: httpsStory,
      examples: [
        "curl -i http://shop.test/",
        "curl https://shop.test/",
        "docker stop web2",
        "curl https://shop.test/",
        "docker logs nginx",
        "docker start web2",
        "wait 10s",
        "curl https://shop.test/",
        "curl https://shop.test/",
        "cert expire",
        "curl https://shop.test/",
        "certbot renew",
        "curl https://shop.test/",
        "nginx -s reload",
        "curl https://shop.test/",
      ],
      initialState: initialHttps,
      execute: runHttps,
      project: (state, event) => ({
        state: applyHttpsEvent(state, event),
        caption: event.payload.name
          ? `${LABELS[event.type]} · ${String(event.payload.name)}`
          : (LABELS[event.type] ?? event.type),
      }),
      summarize: (state) =>
        `${state.backends.filter(({ up }) => up).length} trên 3 backend đang chạy, ${state.answer ?? "chưa có phản hồi"}`,
      scene: httpsScene,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: "nginx nhìn thấy gì",
          head: ["Backend", "Trạng thái", "Đã phục vụ"],
          rows: state.backends.map((backend) => [
            backend.name,
            !backend.up
              ? "Đã tắt"
              : isSkipped(state, backend)
                ? "Bị bỏ qua"
                : "Sẵn sàng",
            backend.served,
          ]),
        }),
      lesson: {
        problem:
          "Người dùng báo trang lỗi, nhưng log ứng dụng trống trơn. Lỗi nằm ở chứng chỉ, ở bộ cân bằng tải hay ở ứng dụng?",
        observe:
          "Đếm số lần phục vụ dưới mỗi backend. Để ý yêu cầu HTTP chỉ xuất hiện sau khi bắt tay TLS xong.",
        steps: [
          "Chạy curl https://shop.test/ ba lần. Mỗi lần một backend khác phục vụ.",
          "Chạy docker stop web2 rồi curl tiếp tới lượt web2. nginx thử, thất bại, chuyển sang web3. Bạn vẫn nhận 200.",
          "Chạy docker start web2. Nó vẫn bị bỏ qua cho tới khi bạn chạy wait 10s.",
          "Tắt cả ba backend rồi curl hai lần. Lần đầu nginx thử từng máy, lần sau nó trả 502 ngay. Đọc docker logs nginx để thấy hai dòng lỗi khác nhau.",
          "Chạy cert expire rồi curl. Không backend nào nhận được yêu cầu.",
          "Chạy certbot renew rồi curl lại. Vẫn lỗi, vì nginx chưa đọc tệp mới. Chạy nginx -s reload để sửa.",
        ],
        explanation:
          "Mỗi lớp có dấu hiệu riêng. Lỗi chứng chỉ xảy ra trước HTTP nên ứng dụng không có log. Lỗi 502 do nginx tạo ra khi mọi backend đều hỏng. Một backend hỏng thì người dùng thường không thấy gì.",
        limits: [
          "Bắt tay theo TLS 1.3, gộp các thông điệp nhỏ. Không mô phỏng nối lại phiên.",
          "Lệnh cert và wait chỉ có trong bài, để tua thời gian.",
          "Bài coi cấu hình upstream có dòng zone. Thiếu dòng này, mỗi tiến trình worker của nginx tự đếm lượt và tự ghi lỗi riêng, nên thứ tự backend trông lộn xộn hơn.",
          "Khi một container tắt, nginx thật chờ khoảng 3 giây mới biết không tới được. Bài không tính thời gian này.",
          "nginx bản mã nguồn mở phát hiện lỗi khi có yêu cầu thật, nên bài không có kiểm tra sức khỏe định kỳ.",
          "curl dùng GET. Với POST đã gửi đi, nginx mặc định không thử lại ở backend khác.",
        ],
        sources: [
          {
            label: "RFC 8446 §2 · Tổng quan TLS 1.3",
            href: "https://www.rfc-editor.org/rfc/rfc8446.html#section-2",
          },
          {
            label: "nginx · max_fails và fail_timeout",
            href: "https://nginx.org/en/docs/http/ngx_http_upstream_module.html#server",
          },
          {
            label: "nginx · proxy_next_upstream",
            href: "https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_next_upstream",
          },
        ],
        quiz: {
          question: "Người dùng nhận 502 Bad Gateway. Điều nào chắc chắn đúng?",
          options: [
            "Chứng chỉ TLS đã hết hạn",
            "nginx vẫn chạy nhưng không nhận được câu trả lời hợp lệ từ phía sau",
            "Tên miền trỏ sai địa chỉ",
          ],
          correct: 1,
          explanation:
            "502 là câu trả lời của nginx, nên DNS, TCP và TLS đều đã xong. Hãy xem các backend.",
        },
      },
    }),
  ],
});
