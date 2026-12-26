import { createElement } from "react";
import { narrateRun } from "../../visualization/moment";
import type { Scene, SceneFlow } from "../../visualization/scene";
import { StateTable } from "../../visualization/StateTable";
import {
  defineLab,
  defineTool,
  type Moment,
} from "../../visualization/tool-module";
import {
  applyTcpEvent,
  inFlight,
  initialTcp,
  runTcp,
  SYN_RETRIES,
  type TcpState,
} from "./tcp-state";
import { tcpStory } from "./tcp-story";

const CONNECT = "nc -v 192.0.2.10 80";
const CUT = "tc qdisc add dev eth0 root netem loss 100%";
const RESTORE = "tc qdisc del dev eth0 root";
const LABELS: Readonly<Record<string, string>> = {
  "tcp.syn.sent": "Gửi SYN",
  "tcp.syn.retried": "Gửi lại SYN",
  "tcp.synack.received": "Nhận SYN-ACK",
  "tcp.connection.opened": "Kết nối mở",
  "tcp.connection.refused": "Bị từ chối",
  "tcp.connection.timedout": "Bỏ cuộc",
  "tcp.connection.closed": "Kết nối đóng",
  "tcp.data.queued": "Chương trình giao dữ liệu",
  "tcp.drop.planned": "Hẹn làm mất một đoạn",
  "tcp.segment.sent": "Gửi đoạn",
  "tcp.segment.lost": "Mất đoạn",
  "tcp.segment.received": "Nhận đoạn",
  "tcp.ack.received": "Nhận ACK",
  "tcp.retransmit.fast": "Gửi lại nhanh",
  "tcp.timer.expired": "Hết giờ chờ",
  "tcp.clock.moved": "Thời gian trôi",
  "tcp.network.changed": "Mạng đổi trạng thái",
  "tcp.server.changed": "Máy chủ đổi trạng thái",
};

const OUT = ["sender", "network", "receiver"];
const BACK = ["receiver", "network", "sender"];

function stepOf({
  event,
  state,
}: Moment<TcpState>): { text: string; flow?: SceneFlow } | null {
  if (!event) return null;
  const { n, again, early, ack, duplicate, waited, at, syn, retry, count } =
    event.payload;
  const go = (
    path: string[],
    label: string,
    text: string,
    outcome: SceneFlow["outcome"] = "delivered",
  ) => ({
    text,
    flow: { path, label, outcome, description: text },
  });
  switch (event.type) {
    case "tcp.syn.sent":
      return go(
        state.linkUp ? OUT : ["sender", "network"],
        "SYN",
        "Máy gửi xin mở kết nối bằng một gói SYN.",
        state.linkUp ? "delivered" : "blocked",
      );
    case "tcp.syn.retried":
      return go(
        ["sender", "network"],
        `SYN lần ${Number(retry) + 1}`,
        `Đợi ${waited} giây không thấy trả lời nên gửi lại SYN. Lần sau nó sẽ đợi lâu gấp đôi.`,
        "blocked",
      );
    case "tcp.synack.received":
      return go(
        BACK,
        "SYN-ACK",
        "Máy chủ đồng ý và cũng xin mở chiều ngược lại.",
      );
    case "tcp.connection.opened":
      return go(
        OUT,
        "ACK",
        "Máy gửi xác nhận. Từ giờ hai bên đếm từng đoạn dữ liệu.",
      );
    case "tcp.connection.refused":
      return go(
        BACK,
        "RST",
        "Máy chủ trả RST ngay: máy còn sống nhưng cổng 80 không có ai nghe. Lỗi này tới tức thì, khác với hết giờ chờ.",
        "blocked",
      );
    case "tcp.connection.timedout":
      return {
        text: syn
          ? `Sau ${SYN_RETRIES} lần gửi lại, hệ điều hành bỏ cuộc. Im lặng hoàn toàn thường do tường lửa hoặc đứt đường truyền.`
          : "Quá lâu không có ACK, hệ điều hành đóng kết nối và báo lỗi cho chương trình.",
      };
    case "tcp.connection.closed":
      return {
        text: "Chương trình ở đầu kia đã tắt nên kết nối đóng lại.",
      };
    case "tcp.data.queued":
      return {
        text: `Chương trình giao ${count} đoạn rồi đi làm việc khác. Từ đây TCP lo.`,
      };
    case "tcp.drop.planned":
      return {
        text: `Đoạn ${n} sẽ biến mất giữa đường ở lần gửi đầu. Không ai báo cho hai máy biết.`,
      };
    case "tcp.segment.sent":
      return go(
        ["sender", "network"],
        `đoạn ${n}`,
        again
          ? `Gửi lại đoạn ${n}, lần thứ ${state.sent[Number(n)]}.`
          : `Gửi đoạn ${n}. Máy gửi giữ một bản cho tới khi có ACK.`,
      );
    case "tcp.segment.lost":
      return go(
        OUT.slice(0, 2),
        `đoạn ${n}`,
        `Đoạn ${n} mất trên đường. Máy gửi chưa biết, vì không có thông báo mất gói nào cả.`,
        "blocked",
      );
    case "tcp.segment.received":
      return go(
        ["network", "receiver"],
        `đoạn ${n}`,
        early
          ? `Đoạn ${n} tới sớm. Máy nhận giữ tạm, vì chương trình phải nhận đúng thứ tự và đoạn ${state.expected} chưa có.`
          : `Đoạn ${n} vào đúng chỗ. Chương trình nhận được tới đoạn ${state.expected - 1}.`,
      );
    case "tcp.ack.received":
      return go(
        BACK,
        `ACK ${ack}`,
        duplicate
          ? `Máy nhận nhắc lại: tôi vẫn đang chờ đoạn ${ack}. Đây là ACK trùng thứ ${state.duplicates}.`
          : `ACK ${ack} nghĩa là đã nhận mọi đoạn trước ${ack}.`,
      );
    case "tcp.retransmit.fast":
      return {
        text: `Ba ACK trùng cho thấy đoạn ${n} mất nhưng các đoạn sau vẫn tới. Máy gửi gửi lại ngay, không chờ hết giờ, và giảm nửa cửa sổ gửi.`,
      };
    case "tcp.timer.expired":
      return {
        text: `Giây ${at}: chờ ${waited} giây mà không có ACK cho đoạn ${n}. Máy gửi thử lại từng đoạn một, và lần sau sẽ chờ ${state.rto} giây.`,
      };
    case "tcp.clock.moved":
      return {
        text:
          state.timer === null
            ? `Giây ${at}. Không có gì đang chờ.`
            : `Giây ${at}. Lần gửi lại kế tiếp ở giây ${state.timer}. Trước lúc đó, kể cả khi mạng đã có lại, dữ liệu vẫn đứng yên.`,
      };
    case "tcp.network.changed":
      return {
        text: state.linkUp
          ? state.timer === null
            ? "Mạng thông trở lại."
            : `Mạng thông trở lại, nhưng TCP không được ai báo. Nó chỉ thử lại vào giây ${state.timer}.`
          : "Mọi gói đi qua đều bị bỏ. Hai đầu vẫn tưởng kết nối còn sống.",
      };
    case "tcp.server.changed":
      return {
        text: state.serverUp
          ? "Máy chủ web chạy và lại nghe ở cổng 80."
          : "Máy chủ web tắt. Máy vẫn bật, chỉ là cổng 80 không còn ai nghe.",
      };
    default:
      return null;
  }
}

function tcpScene(moment: Moment<TcpState>): Scene {
  const { state, event } = moment;
  const step = stepOf(moment);
  const open = inFlight(state);
  const waiting = state.connected && state.una <= state.total;
  const stuck = waiting && state.rto > 1;
  const delivered = state.expected - 1;
  return {
    layout: "lanes",
    cardWidth: 176,
    lanes: ["Máy gửi", "Đường truyền", "Máy nhận", "Chương trình"],
    nodes: [
      {
        id: "sender",
        icon: "terminal",
        title: "TCP bên gửi",
        status: !state.connected
          ? event?.type === "tcp.connection.timedout"
            ? "Đã bỏ cuộc"
            : "Chưa kết nối"
          : waiting
            ? `Chờ ACK đoạn ${state.una}`
            : "Rảnh",
        tone:
          event?.type === "tcp.connection.timedout"
            ? "error"
            : !state.connected
              ? "off"
              : stuck
                ? "warn"
                : waiting
                  ? "active"
                  : "ok",
        lane: 0,
        tags: [`giây ${state.clock}`],
        facts: [
          ["Đang bay", `${open} đoạn`],
          ["Cửa sổ gửi", `${state.cwnd} đoạn`],
          ["Giờ chờ", `${state.rto} giây`],
          [
            "Gửi lại lúc",
            state.timer === null ? "Không hẹn" : `giây ${state.timer}`,
          ],
        ],
        explanation:
          "Phần TCP trong hệ điều hành. Nó đánh số từng đoạn, giữ bản sao và gửi lại khi không thấy xác nhận.",
        actions: state.connected
          ? [
              { label: "Gửi 5 đoạn", command: "send 5" },
              { label: "Chờ 3 giây", command: "wait 3s" },
              { label: "Xem số liệu", command: "ss -ti" },
            ]
          : [{ label: "Kết nối", command: CONNECT }],
      },
      {
        id: "network",
        icon: "network",
        title: "Mạng",
        status: !state.linkUp
          ? "Bỏ mọi gói"
          : state.drops.length
            ? `Sẽ mất đoạn ${state.drops.join(", ")}`
            : "Thông suốt",
        tone: !state.linkUp ? "error" : state.drops.length ? "warn" : "ok",
        lane: 1,
        explanation:
          "Mạng chỉ cố gắng chuyển. Router đầy hàng đợi hoặc sóng yếu thì bỏ gói mà không báo ai.",
        actions: [
          { label: "Làm mất đoạn 2", command: "drop 2" },
          state.linkUp
            ? { label: "Cắt mạng", command: CUT }
            : { label: "Nối lại mạng", command: RESTORE },
        ],
      },
      {
        id: "receiver",
        icon: "server",
        title: "TCP bên nhận",
        status: !state.connected
          ? "Chưa kết nối"
          : state.held.length
            ? `Giữ tạm ${state.held.join(", ")}`
            : `Cần đoạn ${state.expected}`,
        tone: !state.connected ? "off" : state.held.length ? "warn" : "ok",
        lane: 2,
        facts: [
          ["Đang cần", `đoạn ${state.expected}`],
          ["Giữ tạm", state.held.join(", ") || "Không có"],
        ],
        explanation:
          "Bên nhận xếp các đoạn về đúng thứ tự. Mỗi đoạn tới, nó báo lại đoạn kế tiếp đang cần.",
      },
      {
        id: "app",
        icon: "process",
        title: "Máy chủ web",
        status: !state.serverUp
          ? "Đã tắt"
          : delivered
            ? `Đã đọc ${delivered} đoạn`
            : "Chưa có dữ liệu",
        tone: !state.serverUp ? "error" : delivered ? "ok" : "neutral",
        lane: 3,
        explanation:
          "Chương trình chỉ thấy một dòng dữ liệu liền mạch. Một đoạn bị mất làm mọi đoạn sau phải chờ theo.",
        actions: [
          state.serverUp
            ? { label: "Tắt máy chủ web", command: "server stop" }
            : { label: "Bật máy chủ web", command: "server start" },
        ],
      },
    ],
    edges: [
      {
        id: "out",
        from: "sender",
        to: "network",
        dashed: !state.connected,
        description: "Bên gửi đưa đoạn dữ liệu vào mạng.",
      },
      {
        id: "in",
        from: "network",
        to: "receiver",
        dashed: !state.connected || !state.linkUp,
        tone: state.linkUp ? undefined : "error",
        description: "Mạng chuyển đoạn dữ liệu tới bên nhận.",
      },
      {
        id: "read",
        from: "receiver",
        to: "app",
        arrow: true,
        dashed: !state.connected,
        description: "Bên nhận giao dữ liệu đúng thứ tự cho chương trình.",
      },
    ],
    flows: step?.flow ? [step.flow] : [],
    narration:
      step?.text ??
      narrateRun(
        moment,
        `Chạy ${CONNECT} để mở kết nối, rồi send 5 để gửi năm đoạn dữ liệu.`,
      ),
  };
}

export default defineTool({
  id: "tcp",
  title: "Mạng máy tính",
  order: 4.15,
  labs: [
    defineLab<TcpState>({
      id: "tcp-retransmission",
      title: "TCP mất gói và gửi lại",
      topic: "Mạng máy tính · Đánh số, xác nhận và giờ chờ",
      description:
        "Làm mất đúng một đoạn, cắt hẳn mạng, rồi xem TCP phát hiện và bù lại ra sao.",
      examples: [
        CONNECT,
        "send 5",
        "drop 2",
        "send 5",
        "drop 5",
        "send 5",
        "wait 1s",
        CUT,
        "send 3",
        "wait 7s",
        RESTORE,
        "wait 8s",
        "ss -ti",
        "server stop",
        CONNECT,
        "server start",
        CONNECT,
      ],
      initialState: initialTcp,
      execute: runTcp,
      project: (state, event) => ({
        state: applyTcpEvent(state, event),
        caption: `${LABELS[event.type] ?? event.type}${typeof event.payload.n === "number" ? ` · ${event.payload.n}` : ""}`,
      }),
      summarize: (state) =>
        state.connected
          ? `Giây ${state.clock}, xác nhận ${state.una - 1}/${state.total} đoạn, giờ chờ ${state.rto} giây`
          : `Giây ${state.clock}, chưa có kết nối`,
      scene: tcpScene,
      story: tcpStory,
      StateView: ({ state }) => {
        const first = Math.max(1, state.total - 7);
        return createElement(StateTable, {
          caption: "Các đoạn gần nhất",
          head: ["Đoạn", "Số lần gửi", "Trạng thái"],
          rows: state.total
            ? Array.from({ length: state.total - first + 1 }, (_, index) => {
                const n = first + index;
                return [
                  n,
                  state.sent[n] ?? 0,
                  n < state.una
                    ? "Đã xác nhận"
                    : state.held.includes(n)
                      ? "Bên nhận giữ tạm"
                      : state.sent[n]
                        ? "Chờ ACK"
                        : "Chưa gửi",
                ];
              })
            : [["Chưa có", "", ""]],
        });
      },
      lesson: {
        problem:
          "Người dùng than trang web thỉnh thoảng đứng hình đúng một hai giây rồi chạy tiếp. Máy chủ không ghi lỗi nào.",
        observe:
          "So hai kiểu mất gói. Kiểu thứ nhất được bù gần như ngay. Kiểu thứ hai phải ngồi chờ đồng hồ.",
        steps: [
          `Chạy ${CONNECT} rồi send 5. Mỗi đoạn tới nơi, bên nhận trả một ACK.`,
          "Chạy drop 2 rồi send 5. Ba đoạn sau tạo ra ba ACK trùng, nên đoạn mất được gửi lại ngay.",
          "Chạy drop 5 rồi send 5. Đoạn cuối mất thì không còn đoạn nào phía sau để tạo ACK trùng. Phải wait 1s mới có gửi lại.",
          `Chạy ${CUT}, send 3, rồi wait 7s. Giờ chờ tăng 1, 2, 4 rồi 8 giây.`,
          `Chạy ${RESTORE} rồi wait 1s. Mạng đã tốt nhưng dữ liệu vẫn đứng yên tới lần thử kế tiếp. Chờ thêm để thấy nó chạy lại.`,
          `Chạy server stop rồi ${CONNECT}. Bị từ chối ngay lập tức, khác hẳn cảnh chờ mãi khi mạng bị cắt.`,
        ],
        explanation:
          "TCP không biết gói bị mất, nó chỉ suy ra từ ACK. Có đủ ba ACK trùng thì gửi lại ngay, không có thì phải chờ hết giờ, và mỗi lần thất bại giờ chờ tăng gấp đôi. Khi gỡ lỗi: từ chối ngay là cổng đóng, im lặng là gói bị bỏ, còn cột retrans của ss tăng dần là đường truyền kém.",
        limits: [
          "Lệnh send, drop, server và wait chỉ có trong bài. Lệnh tc cần quyền root và có thật.",
          "TCP đánh số từng byte. Bài đánh số đoạn 1000 byte cho dễ đếm, và mỗi đoạn tới có một ACK, trong khi máy thật thường gộp hai đoạn một ACK.",
          "Giờ chờ bắt đầu từ 1 giây theo RFC 6298. Linux cho phép xuống tới 200 mili giây khi đường truyền nhanh.",
          "Linux hiện nay có thêm SACK, RACK và gửi thăm dò cuối, nên mất đoạn cuối thường được bù sớm hơn. Bài mô tả cách gốc trong RFC 5681 và RFC 6582.",
          "Kernel Linux mới thử lại vài SYN đầu cách đều 1 giây, nên thời gian bỏ cuộc hơi khác 127 giây của bài.",
        ],
        sources: [
          {
            label: "RFC 9293 · Giao thức TCP",
            href: "https://www.rfc-editor.org/rfc/rfc9293.html",
          },
          {
            label: "RFC 5681 · Gửi lại nhanh và kiểm soát tắc nghẽn",
            href: "https://www.rfc-editor.org/rfc/rfc5681.html#section-3.2",
          },
          {
            label: "RFC 6298 · Tính giờ chờ gửi lại",
            href: "https://www.rfc-editor.org/rfc/rfc6298.html",
          },
          {
            label: "Linux · Tham số tcp_retries2 và tcp_syn_retries",
            href: "https://docs.kernel.org/networking/ip-sysctl.html",
          },
        ],
        quiz: {
          question:
            "Kết nối tới database báo Connection timed out sau hơn hai phút, trong khi máy đó vẫn ping được. Nghi ngờ gì trước?",
          options: [
            "Database chưa khởi động",
            "Tường lửa đang bỏ im lặng các gói tới cổng đó",
            "Sai mật khẩu",
          ],
          correct: 1,
          explanation:
            "Nếu database chưa chạy, máy sẽ từ chối ngay. Sai mật khẩu chỉ xảy ra sau khi đã kết nối. Im lặng tới hết giờ nghĩa là SYN bị bỏ dọc đường.",
        },
      },
    }),
  ],
});
