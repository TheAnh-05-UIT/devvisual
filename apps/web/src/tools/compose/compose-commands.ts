import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
  type HandlerOutcome,
} from "@devvisual/simulation-core";
import { columns } from "../../visualization/tool-kit";
import { startOrder, type ComposeService } from "./compose-model";
import {
  applyComposeEvent,
  findService,
  isJob,
  isUp,
  sharedNetworks,
  type ComposeState,
} from "./compose-state";
import { portsClash } from "./parse-compose";

type Outcome = HandlerOutcome<ComposeState>;

const PROGRESS: Readonly<Record<string, string>> = {
  created: "Created",
  started: "Started",
  healthy: "Healthy",
  unhealthy: "Error",
  completed: "Exited",
  stopped: "Stopped",
  removed: "Removed",
};

/** Collects events and keeps the state they lead to. */
class Run {
  readonly events: DomainEvent[] = [];
  constructor(public state: ComposeState) {}

  emit(type: string, payload: DomainEvent["payload"]) {
    const event = { type: `compose.${type}`, payload };
    this.events.push(event);
    this.state = applyComposeEvent(this.state, event);
  }

  /** Progress lines of the Compose CLI for everything that happened. */
  progress() {
    return this.events
      .flatMap(({ type, payload }) => {
        const [, kind = "", action = ""] = type.split(".");
        const label = PROGRESS[action];
        const name = payload[kind];
        if (!label || typeof name !== "string") return [];
        if (kind === "service") return [` Container ${name}-1  ${label}`];
        return kind === "network" || kind === "volume"
          ? [` ${kind === "network" ? "Network" : "Volume"} ${name}  ${label}`]
          : [];
      })
      .join("\n");
  }

  done(stdout = this.progress()): Outcome {
    return {
      status: "succeeded",
      nextState: this.state,
      events: this.events,
      output: { stdout, stderr: "" },
    };
  }

  fail(code: string, message: string): Outcome {
    return {
      status: "failed",
      code: `compose.${code}`,
      message,
      nextState: this.state,
      events: this.events,
      output: { stdout: this.progress(), stderr: "" },
    };
  }
}

const usage = (state: ComposeState, message: string) =>
  new Run(state).fail("invalid_arguments", message);

const unknown = (state: ComposeState, name: string) =>
  new Run(state).fail(
    "invalid_arguments",
    `no such service: ${name}. Các service: ${state.project.services.map((service) => service.name).join(", ")}.`,
  );

/** The named services and everything they need, dependencies first. */
function withDependencies(state: ComposeState, names: readonly string[]) {
  const wanted = new Set<string>();
  const visit = (name: string) => {
    const service = findService(state, name);
    if (!service || wanted.has(name)) return;
    wanted.add(name);
    for (const dependency of service.dependsOn) {
      const target = findService(state, dependency.service);
      if (!dependency.required && target?.profiles.length) continue;
      visit(dependency.service);
    }
  };
  names.forEach(visit);
  return startOrder(state.project.services).filter((name) => wanted.has(name));
}

function defaultServices(state: ComposeState) {
  return state.project.services
    .filter(({ profiles }) => !profiles.length)
    .map(({ name }) => name);
}

function createMissing(run: Run, names: readonly string[]) {
  const services = names.map((name) => findService(run.state, name)!);
  const networks = new Set(services.flatMap((service) => service.networks));
  const volumes = new Set(
    services.flatMap(({ mounts }) =>
      mounts.flatMap(({ volume }) => volume ?? []),
    ),
  );
  for (const network of networks)
    if (!run.state.networks.includes(network))
      run.emit("network.created", { network });
  for (const volume of volumes)
    if (!run.state.volumes.includes(volume))
      run.emit("volume.created", { volume });
  for (const name of names)
    if (!run.state.containers[name])
      run.emit("service.created", { service: name });
}

type Wait = Readonly<{ dependency: string; reason: string; message: string }>;

/** Null when every dependency condition holds. */
function blockedBy(
  state: ComposeState,
  service: ComposeService,
): Wait | "waiting" | null {
  let waiting = false;
  for (const { service: name, condition, required } of service.dependsOn) {
    const status = state.containers[name];
    if (!required && !status) continue;
    const target = findService(state, name)!;
    if (condition === "service_healthy") {
      if (status === "healthy") continue;
      if (!target.healthcheck && isUp(state, name))
        return {
          dependency: name,
          reason: "no-healthcheck",
          message: `dependency failed to start: container ${name}-1 has no healthcheck configured. ${name} không khai báo healthcheck nên không bao giờ được coi là khỏe mạnh.`,
        };
      if (status === "unhealthy")
        return {
          dependency: name,
          reason: "unhealthy",
          message: `dependency failed to start: container ${name}-1 is unhealthy. Healthcheck của ${name} không đạt.`,
        };
      waiting = true;
    } else if (condition === "service_completed_successfully") {
      if (status !== "completed") waiting = true;
    } else if (
      !isUp(state, name) &&
      status !== "completed" &&
      status !== "crashed"
    )
      waiting = true;
  }
  return waiting ? "waiting" : null;
}

function reportHealth(run: Run, names: readonly string[]) {
  for (const name of names) {
    if (run.state.containers[name] !== "running") continue;
    if (isJob(run.state.project, name))
      run.emit("service.completed", { service: name });
    else if (findService(run.state, name)!.healthcheck)
      run.emit(
        run.state.failing.includes(name)
          ? "service.unhealthy"
          : "service.healthy",
        { service: name },
      );
  }
}

/** Dependency that runs but cannot answer yet: its check has not passed. */
function notReady(state: ComposeState, name: string) {
  return findService(state, name)!.dependsOn.find(
    ({ service }) =>
      findService(state, service)?.healthcheck &&
      state.containers[service] !== "healthy",
  )?.service;
}

/**
 * Starts in rounds. Whatever may start does so at once. Health checks report
 * only when nothing else can start, because they need time to pass.
 */
function start(run: Run, names: readonly string[]): Outcome {
  let pending = names.filter((name) => !isUp(run.state, name));
  const already = names.filter((name) => !pending.includes(name));
  reportHealth(run, already);
  const started: string[] = [];
  while (pending.length) {
    const ready = pending.filter(
      (name) => blockedBy(run.state, findService(run.state, name)!) === null,
    );
    if (!ready.length) {
      const before = run.events.length;
      reportHealth(run, started.splice(0));
      if (run.events.length === before) break;
      continue;
    }
    for (const name of ready) {
      run.emit("service.started", { service: name });
      const dependency = run.state.impatient.includes(name)
        ? notReady(run.state, name)
        : undefined;
      if (dependency)
        run.emit("service.crashed", { service: name, dependency });
      else started.push(name);
    }
    pending = pending.filter((name) => !ready.includes(name));
  }
  reportHealth(run, started);
  if (!pending.length)
    return run.done(
      run.progress() ||
        names.map((name) => ` Container ${name}-1  Running`).join("\n"),
    );
  let first: Wait | null = null;
  for (const name of pending) {
    const wait = blockedBy(run.state, findService(run.state, name)!);
    if (!wait || wait === "waiting") continue;
    first ??= wait;
    run.emit("service.blocked", {
      service: name,
      dependency: wait.dependency,
      reason: wait.reason,
    });
  }
  return run.fail(
    "dependency_failed",
    `${first?.message ?? "Một service phụ thuộc chưa chạy."} Chưa khởi động được ${pending.join(", ")}.`,
  );
}

function up(state: ComposeState, args: readonly string[]) {
  const names = args.filter((arg) => arg !== "-d" && arg !== "--detach");
  const missing = names.find((name) => !findService(state, name));
  if (missing !== undefined)
    return missing.startsWith("-")
      ? usage(
          state,
          `Bài chưa hỗ trợ tùy chọn ${missing}. Dùng docker compose up -d [SERVICE].`,
        )
      : unknown(state, missing);
  const run = new Run(state);
  const order = withDependencies(
    state,
    names.length ? names : defaultServices(state),
  );
  if (!order.length)
    return run.fail(
      "no_service",
      "Mọi service đều nằm trong profile. Hãy ghi tên service, ví dụ docker compose up -d TÊN.",
    );
  createMissing(run, order);
  return start(run, order);
}

function stopAll(run: Run, names: readonly string[]) {
  for (const name of [...names].reverse())
    if (isUp(run.state, name)) run.emit("service.stopped", { service: name });
}

function ps({ project, containers }: ComposeState, all: boolean) {
  const rows = project.services.flatMap(({ name, ports }) => {
    const status = containers[name];
    if (!status) return [];
    const up = isUp({ containers } as ComposeState, name);
    if (!up && !all) return [];
    const text = {
      created: "Created",
      running: "Up",
      healthy: "Up (healthy)",
      unhealthy: "Up (unhealthy)",
      completed: "Exited (0)",
      crashed: "Exited (1)",
      stopped: "Exited",
    }[status];
    const published = ports
      .filter(({ host }) => up && host !== null)
      .map(
        ({ host, container, protocol }) => `${host}->${container}/${protocol}`,
      )
      .join(", ");
    return [[`${name}-1`, name, text, published]];
  });
  return `${columns([["NAME", "SERVICE", "STATUS", "PORTS"], ...rows])}\n`;
}

function compose(state: ComposeState, args: readonly string[]): Outcome {
  const [verb, ...rest] = args;
  const order = startOrder(state.project.services);
  if (verb === "up") return up(state, rest);
  if (verb === "ps") {
    if (rest.length > 1 || (rest[0] && rest[0] !== "-a"))
      return usage(state, "Dùng docker compose ps hoặc docker compose ps -a.");
    return new Run(state).done(ps(state, rest[0] === "-a"));
  }
  if (verb === "down") {
    const withVolumes = rest[0] === "-v" || rest[0] === "--volumes";
    if (rest.length > (withVolumes ? 1 : 0))
      return usage(
        state,
        "Dùng docker compose down hoặc docker compose down -v.",
      );
    const run = new Run(state);
    stopAll(run, order);
    for (const service of [...order].reverse())
      if (run.state.containers[service])
        run.emit("service.removed", { service });
    for (const { name, external } of state.project.networks)
      if (!external && state.networks.includes(name))
        run.emit("network.removed", { network: name });
    if (withVolumes)
      for (const { name, external } of state.project.volumes)
        if (!external && state.volumes.includes(name))
          run.emit("volume.removed", { volume: name });
    return run.done();
  }
  if (verb !== "stop" && verb !== "start" && verb !== "restart")
    return usage(
      state,
      "Bài hỗ trợ docker compose up -d, stop, start, restart, down và ps.",
    );
  const missing = rest.find((name) => !findService(state, name));
  if (missing !== undefined) return unknown(state, missing);
  const targets = order.filter((name) =>
    rest.length ? rest.includes(name) : Boolean(state.containers[name]),
  );
  const run = new Run(state);
  const absent = targets.find((name) => !state.containers[name]);
  if (!targets.length || (absent && verb !== "stop"))
    return run.fail(
      "no_container",
      `${absent ? `Service "${absent}"` : "Dự án"} chưa có container. Hãy chạy docker compose up -d trước.`,
    );
  if (verb !== "start") stopAll(run, targets);
  if (verb === "stop") return run.done();
  return start(run, targets);
}

const docker: CommandHandler<ComposeState> = ({ args, state }) =>
  args[0] === "compose"
    ? compose(state, args.slice(1))
    : usage(state, "Trong bài này, dùng các lệnh bắt đầu bằng docker compose.");

export type ProbeResult = Readonly<{
  /** Service that receives the call, when one is known. */
  target: string | null;
  network: string | null;
  ok: boolean;
  message: string;
}>;

export function probeHost(state: ComposeState, port: number): ProbeResult {
  const owners = state.project.services.filter(({ ports }) =>
    ports.some(({ host, protocol }) => host === port && protocol === "tcp"),
  );
  const owner = owners.find(({ name }) => isUp(state, name)) ?? owners[0];
  const base = { network: null, target: owner?.name ?? null };
  if (!owner)
    return {
      ...base,
      ok: false,
      message: `Không service nào công bố cổng ${port} ra máy của bạn.`,
    };
  if (!isUp(state, owner.name))
    return {
      ...base,
      ok: false,
      message: `Cổng ${port} thuộc về ${owner.name}, nhưng container này không chạy nên kết nối bị từ chối.`,
    };
  const inside = owner.ports.find(({ host }) => host === port)!.container;
  return {
    ...base,
    ok: true,
    message: `Docker chuyển cổng ${port} trên máy vào cổng ${inside} của ${owner.name}.`,
  };
}

export function probeService(
  state: ComposeState,
  from: ComposeService,
  to: ComposeService,
): ProbeResult {
  const network = sharedNetworks(from, to)[0] ?? null;
  const base = { target: to.name, network };
  if (!isUp(state, from.name))
    return {
      ...base,
      ok: false,
      message: `${from.name} chưa chạy nên không gọi được ai.`,
    };
  if (!network)
    return {
      ...base,
      ok: false,
      message: `${from.name} và ${to.name} không có network chung, nên ${from.name} không tìm được tên ${to.name}.`,
    };
  if (!isUp(state, to.name))
    return {
      ...base,
      ok: false,
      message: `${from.name} và ${to.name} cùng ở network ${network}, nhưng ${to.name} không chạy.`,
    };
  return {
    ...base,
    ok: true,
    message: `DNS của network ${network} trả địa chỉ của ${to.name}, nên ${from.name} kết nối được.`,
  };
}

/** Reads the words of a probe command. Null when they make no sense. */
export function resolveProbe(
  state: ComposeState,
  args: readonly string[],
): ProbeResult | null {
  const [from, to] = args;
  if (args.length !== 2 || !from || !to) return null;
  if (from === "host") {
    return /^\d{1,5}$/.test(to) ? probeHost(state, Number(to)) : null;
  }
  const source = findService(state, from);
  const target = findService(state, to);
  return source && target && source !== target
    ? probeService(state, source, target)
    : null;
}

const probe: CommandHandler<ComposeState> = ({ args, state }) => {
  const result = resolveProbe(state, args);
  if (!result)
    return usage(
      state,
      "Dùng probe host CỔNG hoặc probe SERVICE_GỌI SERVICE_NHẬN.",
    );
  const run = new Run(state);
  return result.ok
    ? run.done(`Kết nối được. ${result.message}\n`)
    : run.fail("unreachable", result.message);
};

const health: CommandHandler<ComposeState> = ({
  args: [verb, name, ...rest],
  state,
}) => {
  if ((verb !== "fail" && verb !== "pass") || !name || rest.length)
    return usage(state, "Dùng health fail SERVICE hoặc health pass SERVICE.");
  const service = findService(state, name);
  if (!service) return unknown(state, name);
  const run = new Run(state);
  if (!service.healthcheck)
    return run.fail(
      "no_healthcheck",
      `${name} không khai báo healthcheck nên Docker không biết nó khỏe hay không.`,
    );
  const failing = state.failing.includes(name);
  if (failing !== (verb === "fail"))
    run.emit(verb === "fail" ? "healthcheck.broken" : "healthcheck.fixed", {
      service: name,
    });
  if (isUp(run.state, name)) {
    const next = verb === "fail" ? "unhealthy" : "healthy";
    if (run.state.containers[name] !== next)
      run.emit(`service.${next}`, { service: name });
  }
  return run.done(
    verb === "fail"
      ? `Healthcheck của ${name} từ giờ không đạt.\n`
      : `Healthcheck của ${name} từ giờ đạt.\n`,
  );
};

const retry: CommandHandler<ComposeState> = ({
  args: [verb, name, ...rest],
  state,
}) => {
  if ((verb !== "on" && verb !== "off") || !name || rest.length)
    return usage(state, "Dùng retry off SERVICE hoặc retry on SERVICE.");
  if (!findService(state, name)) return unknown(state, name);
  const run = new Run(state);
  const on = verb === "on";
  if (state.impatient.includes(name) === on)
    run.emit("retry.changed", { service: name, on });
  return run.done(
    on
      ? `${name} tự thử lại khi service nó cần chưa trả lời.\n`
      : `${name} thoát ngay nếu service nó cần chưa sẵn sàng.\n`,
  );
};

/** Same outcome as editing the file and running `docker compose up -d`. */
function recreate(run: Run, name: string, before: boolean): Outcome {
  if (!before) return run.done("Đã đổi cấu hình.\n");
  if (isUp(run.state, name)) run.emit("service.stopped", { service: name });
  run.emit("service.removed", { service: name });
  createMissing(run, [name]);
  return start(run, [name]);
}

const change: CommandHandler<ComposeState> = ({ args, state }) => {
  const [kind, name, third, fourth, ...rest] = args;
  const help =
    "Dùng change port SERVICE CỔNG_CŨ CỔNG_MỚI, change wait SERVICE SERVICE_CẦN started|healthy, change network SERVICE remove TÊN hoặc change network SERVICE add TÊN.";
  if (!name || !third || !fourth || rest.length) return usage(state, help);
  const service = findService(state, name);
  if (!service) return unknown(state, name);
  const run = new Run(state);
  const existed = Boolean(state.containers[name]);
  if (kind === "wait") {
    if (fourth !== "started" && fourth !== "healthy") return usage(state, help);
    const dependency = service.dependsOn.find((item) => item.service === third);
    if (!dependency)
      return usage(state, `${name} không khai báo depends_on ${third}.`);
    const condition = `service_${fourth}` as const;
    if (dependency.condition === condition)
      return run.done("Điều kiện không đổi.\n");
    run.emit("condition.changed", {
      service: name,
      dependency: third,
      condition,
    });
    return recreate(run, name, existed);
  }
  if (kind === "port") {
    const [from, to] = [Number(third), Number(fourth)];
    if (
      ![from, to].every(
        (port) => Number.isInteger(port) && port > 0 && port < 65536,
      )
    )
      return usage(state, "Cổng phải là số từ 1 đến 65535.");
    const port = service.ports.find(({ host }) => host === from);
    if (!port)
      return usage(state, `${name} không công bố cổng ${from} ra máy.`);
    if (from === to) return run.done("Cổng không đổi.\n");
    const clash = state.project.services.find((other) =>
      other.ports.some(
        (taken) => taken !== port && portsClash(taken, { ...port, host: to }),
      ),
    );
    if (clash)
      return run.fail(
        "port_in_use",
        `Cổng ${to} trên máy đã được ${clash.name} dùng. Hãy chọn cổng khác.`,
      );
    run.emit("port.changed", { service: name, from, to });
    return recreate(run, name, existed);
  }
  if (kind !== "network" || (third !== "remove" && third !== "add"))
    return usage(state, help);
  const attached = service.networks.includes(fourth);
  if (third === "add") {
    if (service.networkMode)
      return usage(state, `${name} dùng network_mode nên không nối thêm được.`);
    if (!state.project.networks.some((network) => network.name === fourth))
      return usage(state, `File không khai báo network "${fourth}".`);
    if (attached) return run.done(`${name} đã ở trong ${fourth}.\n`);
    run.emit("network.attached", { service: name, network: fourth });
  } else {
    if (!attached)
      return usage(state, `${name} không nối vào network "${fourth}".`);
    if (service.networks.length === 1 && fourth === "default")
      return usage(
        state,
        `${name} không ghi networks nên Compose luôn nối nó vào default. Muốn tách ra, hãy khai báo một network khác.`,
      );
    run.emit("network.detached", { service: name, network: fourth });
    // Without a `networks` entry Compose falls back to the default network.
    if (!findService(run.state, name)!.networks.length)
      run.emit("network.attached", { service: name, network: "default" });
  }
  return recreate(run, name, existed);
};

const registry = createCommandRegistry<ComposeState>([
  { name: "docker", handler: docker },
  { name: "probe", handler: probe },
  { name: "health", handler: health },
  { name: "retry", handler: retry },
  { name: "change", handler: change },
]);

export function runComposeCommand(
  state: ComposeState,
  commandLine: string,
  context: ExecutionContext,
) {
  return executeCommand({ registry, state, commandLine, context });
}
