import type { DomainEvent } from "@devvisual/simulation-core";
import { columns, createRunner, recorder } from "../../visualization/tool-kit";

export const SCRAPE = 15;
export const THRESHOLD = 80;
export const FOR = 60;
export const GROUP_WAIT = 30;

export const ALERTS = ["HighCPU", "InstanceDown"] as const;
export type AlertName = (typeof ALERTS)[number];
/** Times are seconds on the lab clock. Null means "not in this state". */
export type Alert = Readonly<{
  pendingSince: number | null;
  firingSince: number | null;
  notified: boolean;
}>;

export type MonitoringState = Readonly<{
  clock: number;
  /** Real CPU load of the server. */
  load: number;
  exporter: boolean;
  /** Last samples, newest last. Null marks a failed scrape. */
  samples: readonly (number | null)[];
  /** InstanceDown exists only after the learner adds it. */
  downRule: boolean;
  alerts: Readonly<Record<AlertName, Alert>>;
  /** Alert name and the moment its silence ends. */
  silences: Readonly<Partial<Record<AlertName, number>>>;
  inbox: number;
}>;

const QUIET: Alert = { pendingSince: null, firingSince: null, notified: false };

export const initialMonitoring: MonitoringState = Object.freeze({
  clock: 0,
  load: 35,
  exporter: true,
  samples: [35],
  downRule: false,
  alerts: { HighCPU: QUIET, InstanceDown: QUIET },
  silences: {},
  inbox: 0,
});

export const statusOf = ({ pendingSince, firingSince }: Alert) =>
  firingSince !== null
    ? "firing"
    : pendingSince !== null
      ? "pending"
      : "inactive";
export const isSilenced = (state: MonitoringState, name: AlertName) =>
  (state.silences[name] ?? 0) > state.clock;
/** The alert worth showing first. */
export const loudest = (state: MonitoringState): AlertName =>
  [...ALERTS].sort(
    (a, b) =>
      ["firing", "pending", "inactive"].indexOf(statusOf(state.alerts[a])) -
      ["firing", "pending", "inactive"].indexOf(statusOf(state.alerts[b])),
  )[0]!;

const isAlert = (value: unknown): value is AlertName =>
  ALERTS.some((name) => name === value);

export function applyMonitoringEvent(
  state: MonitoringState,
  { type, payload }: DomainEvent,
): MonitoringState {
  const name = isAlert(payload.alert) ? payload.alert : null;
  const alert = (change: Partial<Alert>) =>
    name
      ? {
          ...state,
          alerts: {
            ...state.alerts,
            [name]: { ...state.alerts[name], ...change },
          },
        }
      : state;
  switch (type) {
    case "monitoring.load.changed":
      return { ...state, load: Number(payload.value) };
    case "monitoring.exporter.changed":
      return { ...state, exporter: payload.up === true };
    case "monitoring.rule.added":
      return { ...state, downRule: true };
    case "monitoring.sample.scraped":
      return {
        ...state,
        clock: Number(payload.at),
        samples: [
          ...state.samples,
          typeof payload.value === "number" ? payload.value : null,
        ].slice(-12),
      };
    case "monitoring.alert.pending":
      return alert({ pendingSince: state.clock });
    case "monitoring.alert.fired":
      return alert({ firingSince: state.clock, pendingSince: null });
    case "monitoring.alert.cancelled":
    case "monitoring.alert.resolved":
      return alert(QUIET);
    case "monitoring.notice.sent":
      return { ...alert({ notified: true }), inbox: state.inbox + 1 };
    case "monitoring.silence.added":
      return name
        ? {
            ...state,
            silences: { ...state.silences, [name]: Number(payload.until) },
          }
        : state;
    case "monitoring.silence.expired":
      return { ...state, silences: {} };
    default:
      return state;
  }
}

/** One scrape followed by one evaluation of the alert rules. */
function tick(log: ReturnType<typeof recorder<MonitoringState>>) {
  const { load, exporter } = log.state;
  log.emit("monitoring.sample.scraped", {
    at: log.state.clock + SCRAPE,
    value: exporter ? load : null,
  });
  const matches: Readonly<Record<AlertName, boolean>> = {
    HighCPU: exporter && load > THRESHOLD,
    InstanceDown: log.state.downRule && !exporter,
  };
  for (const alert of ALERTS) {
    const { clock } = log.state;
    const { pendingSince, firingSince, notified } = log.state.alerts[alert];
    if (!matches[alert]) {
      if (firingSince !== null)
        log.emit("monitoring.alert.resolved", { alert });
      else if (pendingSince !== null)
        log.emit("monitoring.alert.cancelled", { alert });
    } else if (firingSince !== null) {
      if (
        !notified &&
        !isSilenced(log.state, alert) &&
        clock - firingSince >= GROUP_WAIT
      )
        log.emit("monitoring.notice.sent", { alert });
    } else if (pendingSince === null)
      log.emit("monitoring.alert.pending", { alert });
    else if (clock - pendingSince >= FOR)
      log.emit("monitoring.alert.fired", { alert });
  }
}

const SILENCE_ID = "1c6f1f73-aa07-418a-a7a9-d6bbb486f9da";
const silenceId = (name: AlertName) =>
  name === "HighCPU" ? SILENCE_ID : `2${SILENCE_ID.slice(1)}`;
const seconds = (text: string) => {
  const match = /^(\d{1,3})(s|m|h)$/.exec(text);
  return match
    ? Number(match[1]) * { s: 1, m: 60, h: 3600 }[match[2] as "s" | "m" | "h"]
    : 0;
};

export const runMonitoring = createRunner<MonitoringState>("monitoring", {
  load: ({ args, state }) => {
    const log = recorder(state, applyMonitoringEvent);
    const value = /^\d{1,3}$/.test(args[0] ?? "") ? Number(args[0]) : NaN;
    if (args.length !== 1 || !(value <= 100))
      return log.fail(
        "monitoring.invalid_arguments",
        "Nhập mức CPU từ 0 đến 100, ví dụ load 95.",
      );
    log.emit("monitoring.load.changed", { value });
    return log.done(
      `CPU thật là ${value}%. Prometheus sẽ biết ở lần đọc tiếp theo.`,
    );
  },
  wait: ({ args, state }) => {
    const log = recorder(state, applyMonitoringEvent);
    const span = seconds(args[0] ?? "");
    if (args.length !== 1 || span < SCRAPE || span > 300)
      return log.fail(
        "monitoring.invalid_arguments",
        "Nhập từ 15s đến 5m, ví dụ wait 30s hoặc wait 2m.",
      );
    const ticks = Math.floor(span / SCRAPE);
    for (let index = 0; index < ticks; index += 1) tick(log);
    const name = loudest(log.state);
    return log.done(
      `Đã qua ${ticks * SCRAPE} giây. ${name}: ${statusOf(log.state.alerts[name])}.`,
    );
  },
  exporter: ({ args, state }) => {
    const log = recorder(state, applyMonitoringEvent);
    if (args.length !== 1 || (args[0] !== "stop" && args[0] !== "start"))
      return log.fail(
        "monitoring.invalid_arguments",
        "Dùng exporter stop hoặc exporter start.",
      );
    const up = args[0] === "start";
    if (up === state.exporter) return log.done("Exporter không đổi.");
    log.emit("monitoring.exporter.changed", { up });
    return log.done(up ? "node_exporter đã chạy." : "node_exporter đã dừng.");
  },
  rule: ({ args, state }) => {
    const log = recorder(state, applyMonitoringEvent);
    if (args.join(" ") !== "add InstanceDown")
      return log.fail(
        "monitoring.invalid_arguments",
        "Bài có sẵn một quy tắc để thêm: rule add InstanceDown.",
      );
    if (state.downRule) return log.done("InstanceDown đã có.");
    log.emit("monitoring.rule.added");
    return log.done(
      "- alert: InstanceDown\n  expr: up == 0\n  for: 1m\nĐã nạp quy tắc.",
    );
  },
  promtool: ({ args, state }) => {
    const log = recorder(state, applyMonitoringEvent);
    if (args.join(" ") !== "query instant http://localhost:9090 up")
      return log.fail(
        "monitoring.invalid_arguments",
        "Bài hỗ trợ promtool query instant http://localhost:9090 up.",
      );
    const up = state.samples.at(-1) === null ? 0 : 1;
    return log.done(
      `up{instance="web1:9100", job="node"} => ${up} @[${state.clock}]`,
    );
  },
  amtool: ({ args, state }) => {
    const log = recorder(state, applyMonitoringEvent);
    const [noun, verb, ...rest] = args;
    if (noun === "silence" && verb === "add") {
      let matcher = "";
      let comment = "";
      let span = 3600;
      for (let index = 0; index < rest.length; index += 1) {
        const arg = rest[index]!;
        if (arg === "-c" || arg === "--comment") comment = rest[++index] ?? "";
        else if (arg === "-d" || arg === "--duration")
          span = seconds(rest[++index] ?? "");
        else if (!matcher && !arg.startsWith("-")) matcher = arg;
        else
          return log.fail(
            "monitoring.unsupported_option",
            `Bài chỉ nhận một matcher, -c và -d. Phần "${arg}" bị bỏ ngoài.`,
          );
      }
      if (!matcher)
        return log.fail(
          "monitoring.no_matcher",
          'amtool: error: no matchers specified. Phải nói rõ tắt tiếng cảnh báo nào: amtool silence add alertname=HighCPU -c "bảo trì".',
        );
      const name = matcher.replace(/^alertname=/, "").replaceAll('"', "");
      if (!isAlert(name))
        return log.fail(
          "monitoring.unknown_alert",
          "Bài có hai cảnh báo: alertname=HighCPU và alertname=InstanceDown.",
        );
      if (!comment)
        return log.fail(
          "monitoring.no_comment",
          "amtool: error: comment required by config. Thêm lý do bằng -c, để người trực sau biết vì sao im lặng.",
        );
      if (!span)
        return log.fail(
          "monitoring.invalid_arguments",
          "Thời hạn viết như -d 30m hoặc -d 2h.",
        );
      log.emit("monitoring.silence.added", {
        alert: name,
        until: state.clock + span,
      });
      return log.done(silenceId(name));
    }
    const active = ALERTS.filter((name) => isSilenced(state, name));
    if (noun === "silence" && verb === "query" && !rest.length)
      return log.done(
        columns([
          ["ID", "Matchers", "Ends At"],
          ...active.map((name) => [
            silenceId(name),
            `alertname="${name}"`,
            `giây ${state.silences[name]}`,
          ]),
        ]),
      );
    if (
      noun === "silence" &&
      verb === "expire" &&
      (!rest.length || active.some((name) => rest[0] === silenceId(name)))
    ) {
      if (!active.length)
        return log.fail(
          "monitoring.no_silence",
          "Không có khoảng tắt tiếng nào đang hiệu lực.",
        );
      log.emit("monitoring.silence.expired");
      return log.done();
    }
    return log.fail(
      "monitoring.invalid_arguments",
      'Dùng amtool silence add alertname=HighCPU -c "bảo trì", amtool silence query hoặc amtool silence expire.',
    );
  },
});
