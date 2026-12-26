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
  applyMonitoringEvent,
  FOR,
  GROUP_WAIT,
  initialMonitoring,
  isSilenced,
  loudest,
  runMonitoring,
  SCRAPE,
  statusOf,
  THRESHOLD,
  type MonitoringState,
} from "./monitoring-state";
import { monitoringStory } from "./monitoring-story";

const LABELS: Readonly<Record<string, string>> = {
  "monitoring.load.changed": "Tải máy chủ đổi",
  "monitoring.exporter.changed": "Exporter đổi trạng thái",
  "monitoring.sample.scraped": "Đọc số đo",
  "monitoring.alert.pending": "Bắt đầu theo dõi",
  "monitoring.alert.fired": "Cảnh báo bật",
  "monitoring.alert.cancelled": "Hủy theo dõi",
  "monitoring.alert.resolved": "Cảnh báo tắt",
  "monitoring.notice.sent": "Gửi thông báo",
  "monitoring.silence.added": "Tắt tiếng",
  "monitoring.silence.expired": "Bỏ tắt tiếng",
  "monitoring.rule.added": "Thêm quy tắc",
};

function stepOf({
  event,
  state,
}: Moment<MonitoringState>): { text: string; flow?: SceneFlow } | null {
  if (!event) return null;
  const { value, up, at, until } = event.payload;
  const name = String(event.payload.alert);
  const cpu = name === "HighCPU";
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
    case "monitoring.load.changed":
      return {
        text: `CPU thật vừa thành ${value}%. Prometheus chưa biết, vì nó chỉ hỏi ${SCRAPE} giây một lần.`,
      };
    case "monitoring.exporter.changed":
      return {
        text: up
          ? "Exporter chạy lại và sẵn sàng trả lời."
          : "Exporter dừng. Máy chủ vẫn chạy, nhưng không ai đo được nó.",
      };
    case "monitoring.sample.scraped":
      return typeof value === "number"
        ? go(
            ["exporter", "prometheus"],
            `${value}%`,
            `Giây ${at}: Prometheus chủ động tới lấy số đo, được ${value}%.`,
          )
        : go(
            ["prometheus", "exporter"],
            "không trả lời",
            `Giây ${at}: đọc thất bại, Prometheus ghi up = 0. Không có số liệu thì quy tắc CPU im lặng, dù máy có thể đang quá tải.`,
            "blocked",
          );
    case "monitoring.alert.pending":
      return {
        text: !cpu
          ? `up = 0 khớp quy tắc InstanceDown. Phải kéo dài ${FOR} giây mới báo, phòng khi exporter chỉ khởi động lại.`
          : `CPU vượt ${THRESHOLD}% nhưng chưa báo ngay. Quy tắc đòi tình trạng này kéo dài ${FOR} giây, để một cú tăng ngắn không đánh thức ai.`,
      };
    case "monitoring.alert.fired":
      return go(
        ["prometheus", "alertmanager"],
        name,
        `Điều kiện của ${name} đúng liên tục ${FOR} giây. Prometheus chuyển cảnh báo sang Alertmanager.`,
      );
    case "monitoring.alert.cancelled":
      return {
        text: cpu
          ? "Điều kiện hết đúng trước khi đủ thời gian. Không ai bị làm phiền."
          : "Exporter trả lời lại trước khi đủ thời gian. Không ai bị làm phiền.",
      };
    case "monitoring.alert.resolved":
      return go(
        ["prometheus", "alertmanager"],
        "đã hết",
        !cpu
          ? "Prometheus đọc lại được số đo nên InstanceDown tắt."
          : state.exporter
            ? "CPU trở lại bình thường nên cảnh báo tắt."
            : "Cảnh báo tắt vì mất số liệu, không phải vì máy đã khỏe. Đây là một cái bẫy hay gặp.",
      );
    case "monitoring.notice.sent":
      return go(
        ["alertmanager", "phone"],
        name,
        `Alertmanager chờ ${GROUP_WAIT} giây để gom các cảnh báo cùng nhóm, rồi gửi một tin duy nhất.`,
      );
    case "monitoring.silence.added":
      return {
        text: `Tới giây ${until}, Alertmanager không gửi tin về ${name}. Cảnh báo vẫn được tính, nên hợp khi bạn đang bảo trì.`,
      };
    case "monitoring.silence.expired":
      return { text: "Alertmanager lại gửi tin bình thường." };
    case "monitoring.rule.added":
      return {
        text: "Quy tắc mới canh chính việc thu thập: up = 0 kéo dài 1 phút thì báo. Mất số liệu không còn là im lặng.",
      };
    default:
      return null;
  }
}

function monitoringScene(moment: Moment<MonitoringState>): Scene {
  const { state } = moment;
  const step = stepOf(moment);
  const name = loudest(state);
  const { pendingSince, notified } = state.alerts[name];
  const alert = statusOf(state.alerts[name]);
  const silenced = isSilenced(state, name);
  const last = state.samples.at(-1);
  const waited = pendingSince === null ? 0 : state.clock - pendingSince;
  return {
    layout: "lanes",
    cardWidth: 164,
    lanes: ["Máy chủ", "Thu thập", "Báo tin", "Con người"],
    nodes: [
      {
        id: "exporter",
        icon: "server",
        title: "node_exporter",
        status: state.exporter ? `CPU thật ${state.load}%` : "Không trả lời",
        tone: !state.exporter
          ? "error"
          : state.load > THRESHOLD
            ? "warn"
            : "ok",
        lane: 0,
        explanation:
          "Một chương trình nhỏ trên máy chủ, trả số đo khi được hỏi. Nó không lưu và không tự gửi đi đâu.",
        actions: [
          { label: "Tăng CPU 95%", command: "load 95" },
          { label: "Hạ CPU 30%", command: "load 30" },
          state.exporter
            ? { label: "Dừng exporter", command: "exporter stop" }
            : { label: "Chạy exporter", command: "exporter start" },
        ],
      },
      {
        id: "prometheus",
        icon: "database",
        title: "Prometheus",
        status:
          alert === "firing"
            ? `${name} bật`
            : alert === "pending"
              ? `Theo dõi ${waited}/${FOR}s`
              : last === null
                ? "Mất số liệu"
                : `Thấy ${last}%`,
        tone:
          alert === "firing"
            ? "error"
            : alert === "pending" || last === null
              ? "warn"
              : "ok",
        lane: 1,
        tags: [`giây ${state.clock}`],
        explanation: `Prometheus đọc số đo ${SCRAPE} giây một lần, lưu lại và xét quy tắc trên những gì nó đã thấy, không phải trên thực tế.`,
        facts: [
          ["HighCPU", `cpu > ${THRESHOLD}, for: 1m`],
          ["InstanceDown", state.downRule ? "up == 0, for: 1m" : "Chưa có"],
          [
            "Gần nhất",
            state.samples
              .map((sample) => (sample === null ? "×" : sample))
              .join(" "),
          ],
        ],
        actions: [
          { label: "Chờ 30 giây", command: "wait 30s" },
          { label: "Chờ 2 phút", command: "wait 2m" },
          ...(state.downRule
            ? []
            : [
                {
                  label: "Thêm InstanceDown",
                  command: "rule add InstanceDown",
                },
              ]),
        ],
      },
      {
        id: "alertmanager",
        icon: "process",
        title: "Alertmanager",
        status: silenced
          ? "Đang tắt tiếng"
          : alert === "firing" && !notified
            ? "Đang gom nhóm"
            : alert === "firing"
              ? "Đã gửi"
              : "Rảnh",
        tone: silenced ? "off" : alert === "firing" ? "active" : "neutral",
        lane: 2,
        explanation:
          "Prometheus quyết định có chuyện hay không. Alertmanager quyết định báo cho ai, lúc nào và gộp thế nào.",
        actions: [
          silenced
            ? { label: "Bỏ tắt tiếng", command: "amtool silence expire" }
            : {
                label: "Tắt tiếng HighCPU",
                command: 'amtool silence add alertname=HighCPU -c "bảo trì"',
              },
        ],
      },
      {
        id: "phone",
        icon: "user",
        title: "Người trực",
        status: state.inbox ? `${state.inbox} tin nhắn` : "Đang ngủ yên",
        tone: notified ? "error" : "neutral",
        lane: 3,
        explanation:
          "Mỗi tin nhắn là một lần làm phiền. Báo quá nhiều thì người trực sẽ bắt đầu bỏ qua.",
      },
    ],
    edges: [
      {
        id: "scrape",
        from: "exporter",
        to: "prometheus",
        label: `${SCRAPE}s một lần`,
        dashed: !state.exporter,
        tone: state.exporter ? "ok" : "error",
        description: "Prometheus đọc số đo từ exporter.",
      },
      {
        id: "fire",
        from: "prometheus",
        to: "alertmanager",
        tone: alert === "firing" ? "error" : undefined,
        description: "Prometheus gửi cảnh báo cho Alertmanager.",
      },
      {
        id: "notify",
        from: "alertmanager",
        to: "phone",
        dashed: silenced,
        tone: notified ? "error" : undefined,
        description: "Alertmanager gửi tin cho người trực.",
      },
    ],
    flows: step?.flow ? [step.flow] : [],
    narration:
      step?.text ??
      narrateRun(
        moment,
        "Chạy load 95 rồi wait 2m để xem từ lúc quá tải đến lúc có tin nhắn mất bao lâu.",
      ),
  };
}

export default defineTool({
  id: "monitoring",
  title: "Giám sát",
  order: 10,
  labs: [
    defineLab<MonitoringState>({
      id: "prometheus-alerts",
      story: monitoringStory,
      title: "Từ quá tải đến tin nhắn",
      topic: "Giám sát · Prometheus, quy tắc cảnh báo và Alertmanager",
      description:
        "Tăng tải máy chủ, cho thời gian trôi và xem cảnh báo bật lúc nào.",
      examples: [
        "load 95",
        "wait 30s",
        "wait 2m",
        "exporter stop",
        "wait 30s",
        "exporter start",
        "load 30",
        "wait 1m",
        "rule add InstanceDown",
        "exporter stop",
        "wait 2m",
        "promtool query instant http://localhost:9090 up",
        "exporter start",
        "wait 1m",
      ],
      initialState: initialMonitoring,
      execute: runMonitoring,
      project: (state, event) => ({
        state: applyMonitoringEvent(state, event),
        caption: `${LABELS[event.type] ?? event.type}${event.payload.alert ? ` · ${String(event.payload.alert)}` : ""}`,
      }),
      summarize: (state) =>
        `Giây ${state.clock}, ${loudest(state)} ${statusOf(state.alerts[loudest(state)])}, ${state.inbox} tin nhắn`,
      scene: monitoringScene,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: `Tại giây ${state.clock}`,
          head: ["Câu hỏi", "Trả lời"],
          rows: [
            ["CPU thật", `${state.load}%`],
            [
              "Prometheus thấy",
              state.samples.at(-1) === null
                ? "Không có số liệu"
                : `${state.samples.at(-1)}%`,
            ],
            ["HighCPU", statusOf(state.alerts.HighCPU)],
            [
              "InstanceDown",
              state.downRule
                ? statusOf(state.alerts.InstanceDown)
                : "Chưa có quy tắc",
            ],
            ["Tin đã gửi", state.inbox],
          ],
        }),
      lesson: {
        problem:
          "Máy chủ quá tải lúc 2:00, nhưng 2:02 điện thoại mới rung. Hai phút đó đi đâu?",
        observe:
          "So sánh CPU thật bên trái với con số Prometheus đang thấy. Chúng không phải lúc nào cũng bằng nhau.",
        steps: [
          "Chạy load 95. Prometheus vẫn thấy số cũ.",
          "Chạy wait 30s. Cảnh báo ở trạng thái pending, chưa ai được báo.",
          "Chạy wait 2m và đếm: chờ đủ 1 phút, rồi Alertmanager chờ thêm 30 giây để gom nhóm.",
          "Khi cảnh báo đang bật, chạy exporter stop rồi wait 30s. Cảnh báo tắt dù máy vẫn quá tải.",
          "Chạy rule add InstanceDown rồi wait 2m. Giờ chính việc mất số liệu cũng đánh thức người trực.",
        ],
        explanation:
          "Độ trễ đến từ ba nơi: chu kỳ đọc, khoảng for và thời gian gom nhóm. Rút ngắn chúng thì biết sớm hơn nhưng dễ báo nhầm. Mất số liệu cần một cảnh báo riêng, vì quy tắc CPU sẽ im lặng.",
        limits: [
          "Lệnh load, wait, exporter và rule chỉ có trong bài. Thật ra bạn sửa file quy tắc rồi cho Prometheus nạp lại.",
          "Prometheus mặc định đọc số đo và xét quy tắc mỗi 1 phút. Bài đặt 15 giây, và xét ngay sau mỗi lần đọc.",
          "Khoảng for 1 phút và ngưỡng 80% do bài chọn. group_wait 30 giây là mặc định của Alertmanager.",
          "Bài không gửi tin báo đã hết, và không nhắc lại sau repeat_interval, mặc định 4 giờ.",
        ],
        sources: [
          {
            label: "Prometheus · Quy tắc cảnh báo",
            href: "https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/",
          },
          {
            label: "Prometheus · Cấu hình và giá trị mặc định",
            href: "https://prometheus.io/docs/prometheus/latest/configuration/configuration/",
          },
          {
            label: "Alertmanager · group_wait",
            href: "https://prometheus.io/docs/alerting/latest/configuration/",
          },
        ],
        quiz: {
          question:
            "CPU vọt lên 95% trong 30 giây rồi hạ xuống. Quy tắc có for: 1m. Người trực nhận được gì?",
          options: ["Một tin nhắn", "Không có gì", "Hai tin: bật rồi tắt"],
          correct: 1,
          explanation:
            "Cảnh báo mới ở trạng thái pending. CPU hạ trước khi đủ 1 phút nên nó bị hủy.",
        },
      },
    }),
  ],
});
