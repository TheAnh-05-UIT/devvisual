import type { DomainEvent } from "@devvisual/simulation-core";
import { createRunner, recorder } from "../../visualization/tool-kit";

export type Backend = Readonly<{
  name: string;
  up: boolean;
  /** nginx skips this server until this moment. */
  skippedUntil: number;
  served: number;
}>;

export type HttpsState = Readonly<{
  /** Certificate nginx holds in memory. */
  certificate: "valid" | "expired";
  /** Certificate file on disk. nginx reads it only on start and reload. */
  certificateFile: "valid" | "expired";
  backends: readonly Backend[];
  /** Index that round robin tries next. */
  next: number;
  clock: number;
  tls: "none" | "hello" | "secure" | "rejected";
  answer: string | null;
  /** Last lines of the nginx error log. */
  errors: readonly string[];
}>;

export const FAIL_TIMEOUT = 10;

export const initialHttps: HttpsState = Object.freeze({
  certificate: "valid",
  certificateFile: "valid",
  backends: ["web1", "web2", "web3"].map((name) => ({
    name,
    up: true,
    skippedUntil: 0,
    served: 0,
  })),
  next: 0,
  clock: 0,
  tls: "none",
  answer: null,
  errors: [],
});

export const isSkipped = (state: HttpsState, backend: Backend) =>
  backend.skippedUntil > state.clock;

const change = (
  state: HttpsState,
  name: unknown,
  update: (backend: Backend) => Partial<Backend>,
): HttpsState => ({
  ...state,
  backends: state.backends.map((backend) =>
    backend.name === name ? { ...backend, ...update(backend) } : backend,
  ),
});

export function applyHttpsEvent(
  state: HttpsState,
  { type, payload }: DomainEvent,
): HttpsState {
  switch (type) {
    case "https.tcp.opened":
      return { ...state, tls: "none", answer: null };
    case "https.tls.hello":
      return { ...state, tls: "hello" };
    case "https.tls.rejected":
      return { ...state, tls: "rejected" };
    case "https.tls.finished":
      return { ...state, tls: "secure" };
    case "https.backend.tried":
      return {
        ...state,
        next:
          (state.backends.findIndex(({ name }) => name === payload.name) + 1) %
          state.backends.length,
      };
    case "https.backend.failed":
      return {
        ...change(state, payload.name, () => ({
          skippedUntil: state.clock + FAIL_TIMEOUT,
        })),
        errors: [
          ...state.errors,
          `connect() failed (113: Host is unreachable) while connecting to upstream, upstream: "http://${String(payload.name)}:80/"`,
        ].slice(-6),
      };
    case "https.backend.exhausted":
      return {
        ...state,
        errors: [
          ...state.errors,
          'no live upstreams while connecting to upstream, upstream: "http://shop/"',
        ].slice(-6),
      };
    case "https.backend.answered":
      return change(state, payload.name, ({ served }) => ({
        served: served + 1,
      }));
    case "https.response.sent":
      return { ...state, answer: String(payload.status) };
    case "https.backend.stopped":
      return {
        ...change(state, payload.name, () => ({ up: false })),
        answer: null,
      };
    case "https.backend.started":
      return {
        ...change(state, payload.name, () => ({ up: true })),
        answer: null,
      };
    case "https.certificate.expired":
      return {
        ...state,
        certificate: "expired",
        certificateFile: "expired",
        tls: "none",
        answer: null,
      };
    case "https.certificate.renewed":
      return { ...state, certificateFile: "valid", tls: "none", answer: null };
    case "https.nginx.reloaded":
      return {
        ...state,
        certificate: state.certificateFile,
        backends: state.backends.map((item) => ({ ...item, skippedUntil: 0 })),
        next: 0,
        tls: "none",
        answer: null,
      };
    case "https.clock.moved":
      return { ...state, clock: state.clock + Number(payload.seconds) };
    default:
      return state;
  }
}

const page = (title: string) =>
  `<html>\n<head><title>${title}</title></head>\n<body>\n<center><h1>${title}</h1></center>\n<hr><center>nginx</center>\n</body>\n</html>`;

export const runHttps = createRunner<HttpsState>("https", {
  curl: ({ args, state }) => {
    const log = recorder(state, applyHttpsEvent);
    const known = ["-k", "--insecure", "-i", "--include", "-ki", "-ik"];
    const unknown = args.find(
      (arg) => arg.startsWith("-") && !known.includes(arg),
    );
    if (unknown)
      return log.fail(
        "https.unsupported_option",
        `Bài chỉ nhận -k và -i. Tùy chọn ${unknown} bị bỏ ngoài.`,
      );
    const has = (letter: string, long: string) =>
      args.some(
        (arg) => arg === long || (/^-[ki]+$/.test(arg) && arg.includes(letter)),
      );
    const insecure = has("k", "--insecure");
    const include = has("i", "--include");
    const urls = args.filter((arg) => !arg.startsWith("-"));
    const url = urls[0]?.replace(/\/$/, "");
    if (
      urls.length !== 1 ||
      (url !== "https://shop.test" && url !== "http://shop.test")
    )
      return log.fail(
        "https.unsupported_destination",
        "Bài này chỉ có https://shop.test/ và http://shop.test/.",
      );
    const print = (headers: readonly string[], body: string) =>
      log.done(include ? [...headers, "", body].join("\n") : body);
    if (url.startsWith("http://")) {
      log.emit("https.tcp.opened", { port: 80 });
      log.emit("https.response.sent", { status: "301 Moved Permanently" });
      return print(
        [
          "HTTP/1.1 301 Moved Permanently",
          "Server: nginx",
          "Location: https://shop.test/",
        ],
        page("301 Moved Permanently"),
      );
    }
    log.emit("https.tcp.opened", { port: 443 });
    log.emit("https.tls.hello");
    log.emit("https.tls.certificate", {
      expired: state.certificate === "expired",
    });
    if (state.certificate === "expired" && !insecure) {
      log.emit("https.tls.rejected");
      return log.fail(
        "https.certificate_expired",
        "curl: (60) SSL certificate problem: certificate has expired. Chưa có dữ liệu HTTP nào được gửi.",
      );
    }
    log.emit("https.tls.finished");
    log.emit("https.request.sent");
    const count = state.backends.length;
    const start = log.state.next;
    let tried = 0;
    for (let offset = 0; offset < count; offset += 1) {
      const backend = log.state.backends[(start + offset) % count]!;
      if (isSkipped(log.state, backend)) continue;
      tried += 1;
      log.emit("https.backend.tried", { name: backend.name });
      if (backend.up) {
        log.emit("https.backend.answered", { name: backend.name });
        log.emit("https.response.sent", {
          status: "200 OK",
          via: backend.name,
        });
        return print(
          ["HTTP/2 200", "server: nginx", `x-served-by: ${backend.name}`],
          `Xin chào từ ${backend.name}`,
        );
      }
      log.emit("https.backend.failed", { name: backend.name });
    }
    if (!tried) log.emit("https.backend.exhausted");
    log.emit("https.response.sent", { status: "502 Bad Gateway" });
    return print(["HTTP/2 502", "server: nginx"], page("502 Bad Gateway"));
  },
  docker: ({ args, state }) => {
    const log = recorder(state, applyHttpsEvent);
    const [action, name] = args;
    if (args.join(" ") === "logs nginx")
      return log.done(state.errors.map((line) => `[error] ${line}`).join("\n"));
    const backend = state.backends.find((item) => item.name === name);
    if (
      (action !== "stop" && action !== "start") ||
      !backend ||
      args.length !== 2
    )
      return log.fail(
        "https.invalid_arguments",
        "Dùng docker stop hoặc docker start với web1, web2, web3, hoặc docker logs nginx.",
      );
    // Docker prints the name whether or not the container changed.
    if (backend.up === (action === "stop"))
      log.emit(
        action === "stop" ? "https.backend.stopped" : "https.backend.started",
        { name: backend.name },
      );
    return log.done(backend.name);
  },
  cert: ({ args, state }) => {
    const log = recorder(state, applyHttpsEvent);
    if (args.join(" ") !== "expire")
      return log.fail(
        "https.invalid_arguments",
        "Dùng cert expire để tua tới ngày chứng chỉ hết hạn. Gia hạn bằng certbot renew.",
      );
    if (state.certificate === "expired" && state.certificateFile === "expired")
      return log.done("Chứng chỉ vốn đã hết hạn.");
    log.emit("https.certificate.expired");
    return log.done("Ba tháng trôi qua. Chứng chỉ đã hết hạn.");
  },
  certbot: ({ args, state }) => {
    const log = recorder(state, applyHttpsEvent);
    if (args.join(" ") !== "renew")
      return log.fail(
        "https.invalid_arguments",
        "Bài chỉ hỗ trợ certbot renew.",
      );
    if (state.certificateFile === "valid")
      return log.done("No renewals were attempted.");
    log.emit("https.certificate.renewed");
    return log.done(
      "Congratulations, all renewals succeeded:\n  /etc/letsencrypt/live/shop.test/fullchain.pem (success)",
    );
  },
  nginx: ({ args, state }) => {
    const log = recorder(state, applyHttpsEvent);
    if (args.join(" ") !== "-s reload")
      return log.fail(
        "https.invalid_arguments",
        "Bài chỉ hỗ trợ nginx -s reload.",
      );
    log.emit("https.nginx.reloaded");
    return log.done();
  },
  wait: ({ args, state }) => {
    const log = recorder(state, applyHttpsEvent);
    const seconds = Number(/^(\d{1,3})s?$/.exec(args[0] ?? "")?.[1]);
    if (!seconds || args.length !== 1)
      return log.fail(
        "https.invalid_arguments",
        "Nhập số giây, ví dụ wait 10s.",
      );
    log.emit("https.clock.moved", { seconds });
    return log.done(`Đã qua ${seconds} giây.`);
  },
});
