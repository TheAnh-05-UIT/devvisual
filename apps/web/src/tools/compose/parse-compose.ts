import {
  COMPOSE_LIMITS,
  findCycle,
  type ComposeDependency,
  type ComposeDiagnostic,
  type ComposeMount,
  type ComposeParseResult,
  type ComposePort,
  type ComposeResource,
  type ComposeService,
  type DependencyCondition,
} from "./compose-model";
import { YamlFile, type YamlRef } from "./compose-yaml";

const TOP_LEVEL = ["services", "networks", "volumes", "name", "version"];
const TOP_LEVEL_IGNORED = ["configs", "secrets", "include", "models"];
const SERVICE_KEYS = [
  "image",
  "build",
  "ports",
  "networks",
  "network_mode",
  "depends_on",
  "healthcheck",
  "volumes",
  "profiles",
];
/** Valid keys of the Compose Specification that change nothing we draw. */
const SERVICE_IGNORED = [
  ..."annotations attach blkio_config cap_add cap_drop cgroup cgroup_parent command configs container_name cpu_count cpu_percent cpu_period cpu_quota cpu_rt_period cpu_rt_runtime cpu_shares cpus cpuset credential_spec develop device_cgroup_rules devices dns dns_opt dns_search domainname driver_opts entrypoint env_file environment expose external_links extra_hosts gpus group_add hostname init ipc isolation label_file labels links logging mac_address mem_limit mem_reservation mem_swappiness memswap_limit models oom_kill_disable oom_score_adj pid pids_limit platform post_start pre_stop privileged provider pull_policy read_only restart runtime secrets security_opt shm_size stdin_open stop_grace_period stop_signal storage_opt sysctls tmpfs tty ulimits use_api_socket user userns_mode uts volumes_from working_dir".split(
    " ",
  ),
];
const IGNORED_WITH_EFFECT: Readonly<Partial<Record<string, string>>> = {
  extends:
    "extends lấy cấu hình từ service khác. Bài không gộp phần đó, nên service có thể thiếu cấu hình.",
  deploy: "deploy bị bỏ qua. Sơ đồ luôn vẽ một container cho mỗi service.",
  scale: "scale bị bỏ qua. Sơ đồ luôn vẽ một container cho mỗi service.",
  links:
    "links bị bỏ qua. Trong cùng một mạng, service đã gọi nhau được bằng tên.",
};
const CONDITIONS: readonly DependencyCondition[] = [
  "service_started",
  "service_healthy",
  "service_completed_successfully",
];
const NAME = /^[A-Za-z0-9._-]+$/;

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1)
      next[j] = Math.min(
        row[j]! + 1,
        next[j - 1]! + 1,
        row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length]!;
}

export function closest(word: string, options: readonly string[]) {
  const [best] = options
    .map((option) => ({
      option,
      score: distance(word.toLowerCase().slice(0, 64), option.toLowerCase()),
    }))
    .sort((a, b) => a.score - b.score);
  return best && best.score <= Math.max(1, Math.floor(word.length / 3))
    ? best.option
    : null;
}

class ComposeReader {
  readonly diagnostics: ComposeDiagnostic[];

  constructor(file: YamlFile) {
    this.diagnostics = file.diagnostics;
  }

  error(line: number, message: string, fix?: string) {
    this.diagnostics.push({
      severity: "error",
      line,
      message,
      ...(fix ? { fix } : {}),
    });
  }

  warn(line: number, message: string, fix?: string) {
    this.diagnostics.push({
      severity: "warning",
      line,
      message,
      ...(fix ? { fix } : {}),
    });
  }

  ignore(line: number, message: string) {
    this.diagnostics.push({ severity: "ignored", line, message });
  }

  unknownKey(
    key: string,
    line: number,
    where: string,
    options: readonly string[],
  ) {
    const guess = closest(key, options);
    this.error(
      line,
      `${where} không có khóa "${key}".`,
      guess
        ? `Có phải bạn muốn viết "${guess}"?`
        : "Xóa khóa này, hoặc kiểm tra xem nó có bị thụt lề sai cấp không.",
    );
  }

  /** Reports a wrong shape. Empty values are treated as absent. */
  expect(ref: YamlRef, kinds: readonly YamlRef["kind"][], what: string) {
    if (kinds.includes(ref.kind)) return true;
    const names = {
      map: "các cặp khóa: giá trị",
      list: "một danh sách",
      scalar: "một giá trị",
      empty: "để trống",
    };
    this.error(
      ref.line,
      `${what} phải là ${kinds.map((kind) => names[kind]).join(" hoặc ")}.`,
      kinds.includes("list")
        ? "Viết mỗi mục trên một dòng, bắt đầu bằng dấu gạch ngang và dấu cách."
        : "Kiểm tra lại thụt lề và dấu hai chấm.",
    );
    return false;
  }

  resources(root: YamlRef, key: "networks" | "volumes"): ComposeResource[] {
    const ref = root.get(key);
    if (!ref || ref.kind === "empty") return [];
    if (!this.expect(ref, ["map"], key)) return [];
    const label = key === "networks" ? "network" : "volume";
    return ref.entries.map(({ key: name, line, value }) => {
      if (!NAME.test(name))
        this.error(line, `Tên ${label} "${name}" có ký tự không hợp lệ.`);
      if (value.kind !== "empty") this.expect(value, ["map"], name);
      let external = false;
      for (const entry of value.entries) {
        if (entry.key === "external") {
          external = entry.value.flag === true;
          if (external)
            this.warn(
              entry.line,
              `Compose không tạo ${label} "${name}" vì nó là external. Bài giả định nó đã có sẵn.`,
              `Trên máy thật, chạy docker ${label} create trước khi up.`,
            );
        } else if (key === "networks" && entry.key === "internal")
          this.ignore(
            entry.line,
            `networks.${name}.internal bị bỏ qua. Trên Docker thật, mạng này không ra được bên ngoài.`,
          );
        else if (!entry.key.startsWith("x-"))
          this.ignore(entry.line, `${key}.${name}.${entry.key} bị bỏ qua.`);
      }
      return { name, external };
    });
  }

  strings(ref: YamlRef | undefined, what: string): string[] {
    if (!ref || ref.kind === "empty") return [];
    if (!this.expect(ref, ["list"], what)) return [];
    return ref.items.flatMap((item) => item.text ?? []);
  }

  port(value: string, line: number): number | null {
    const port = Number(value);
    if (/^\d+$/.test(value) && port >= 1 && port <= 65535) return port;
    this.error(
      line,
      value === ""
        ? "Thiếu số cổng."
        : `"${value.slice(0, 40)}" không phải là số cổng hợp lệ.`,
      'Dùng số từ 1 đến 65535, ví dụ "8080:80".',
    );
    return null;
  }

  ports(ref: YamlRef | undefined, service: string): ComposePort[] {
    if (!ref || ref.kind === "empty") return [];
    if (!this.expect(ref, ["list"], `${service}.ports`)) return [];
    if (ref.items.length > COMPOSE_LIMITS.portsPerService) {
      this.error(
        ref.line,
        `Bài hỗ trợ tối đa ${COMPOSE_LIMITS.portsPerService} cổng mỗi service.`,
      );
      return [];
    }
    return ref.items.flatMap((item) => this.portItem(item, service) ?? []);
  }

  private portItem(item: YamlRef, service: string): ComposePort | null {
    const { line } = item;
    let raw: [ip: string | null, host: string | null, container: string];
    let protocol = "tcp";
    if (item.kind === "map") {
      for (const { key, line: at } of item.entries) {
        if (["mode", "app_protocol", "name"].includes(key))
          this.ignore(at, `${service}.ports.${key} bị bỏ qua.`);
        else if (
          !["target", "published", "host_ip", "protocol"].includes(key) &&
          !key.startsWith("x-")
        )
          this.unknownKey(key, at, `${service}.ports`, [
            "target",
            "published",
            "host_ip",
            "protocol",
          ]);
      }
      const target = item.get("target")?.text;
      if (!target) {
        this.error(
          line,
          `Cổng của "${service}" thiếu target.`,
          "Thêm target là cổng mà ứng dụng nghe bên trong container.",
        );
        return null;
      }
      protocol = item.get("protocol")?.text ?? "tcp";
      raw = [
        item.get("host_ip")?.text ?? null,
        item.get("published")?.text ?? null,
        target,
      ];
    } else {
      const text = item.text;
      if (text === null) {
        this.expect(item, ["scalar", "map"], `${service}.ports`);
        return null;
      }
      const match =
        /^(?:(?:(\[[^\]]*\]|[^:]*):)?([^:]*):)?([^:/]*)(?:\/(\w+))?$/.exec(
          text,
        );
      if (!match) {
        this.error(
          line,
          `Không đọc được cổng "${text.slice(0, 60)}".`,
          'Viết theo dạng "CỔNG_MÁY:CỔNG_CONTAINER", ví dụ "8080:80".',
        );
        return null;
      }
      protocol = match[4] ?? "tcp";
      raw = [match[1] ?? null, match[2] ?? null, match[3] ?? ""];
    }
    const [ip, host, container] = raw;
    if (/^\d+-\d+$/.test(container) || /^\d+-\d+$/.test(host ?? "")) {
      this.ignore(
        line,
        `Dải cổng của "${service}" bị bỏ qua. Hãy ghi từng cổng để thấy trên sơ đồ.`,
      );
      return null;
    }
    if (protocol !== "tcp" && protocol !== "udp") {
      this.error(
        line,
        `Giao thức "${protocol}" không hợp lệ.`,
        "Dùng tcp hoặc udp.",
      );
      return null;
    }
    const inside = this.port(container, line);
    const published =
      host === null || host === "" ? null : this.port(host, line);
    if (inside === null || (host && published === null)) return null;
    return { ip: ip || null, host: published, container: inside, protocol };
  }

  private mount(
    item: YamlRef,
    service: string,
    declared: readonly string[],
  ): ComposeMount | null {
    let source: string | null;
    let target: string;
    let readOnly = false;
    let named: boolean;
    if (item.kind === "map") {
      const type = item.get("type")?.text ?? "volume";
      target = item.get("target")?.text ?? "";
      source = item.get("source")?.text ?? null;
      readOnly = item.get("read_only")?.flag === true;
      for (const { key, line } of item.entries)
        if (!["type", "source", "target", "read_only"].includes(key))
          this.ignore(line, `${service}.volumes.${key} bị bỏ qua.`);
      if (type !== "volume" && type !== "bind") {
        this.ignore(
          item.line,
          `Mount kiểu ${type.slice(0, 20)} của "${service}" bị bỏ qua.`,
        );
        return null;
      }
      named = type === "volume" && source !== null;
    } else {
      const text = item.text;
      if (text === null) {
        this.expect(item, ["scalar", "map"], `${service}.volumes`);
        return null;
      }
      const drive = /^[A-Za-z]:[\\/]/.test(text) ? text.slice(0, 2) : "";
      const parts = text.slice(drive.length).split(":");
      if (parts.length > 3) {
        this.error(
          item.line,
          `Không đọc được volume "${text.slice(0, 60)}".`,
          'Viết theo dạng "NGUỒN:ĐÍCH", ví dụ "data:/var/lib/data".',
        );
        return null;
      }
      source = parts.length > 1 ? drive + parts[0] : null;
      target = parts.length > 1 ? parts[1]! : parts[0]!;
      readOnly = (parts[2] ?? "").split(",").includes("ro");
      named = source !== null && !drive && !/^[./~]/.test(source);
    }
    if (!target) {
      this.error(
        item.line,
        `Volume của "${service}" thiếu đường dẫn trong container.`,
        'Thêm phần đích, ví dụ "data:/var/lib/data".',
      );
      return null;
    }
    if (named && !declared.includes(source!)) {
      const guess = closest(source!, declared);
      this.error(
        item.line,
        `"${service}" dùng volume "${source}" chưa được khai báo.`,
        guess
          ? `Có phải bạn muốn dùng "${guess}"?`
          : `Thêm "${source}:" vào khối volumes ở cấp ngoài cùng, hoặc viết "./${source}" nếu đây là thư mục.`,
      );
      return null;
    }
    return {
      volume: named ? source : null,
      path: named ? null : source,
      target,
      readOnly,
    };
  }

  private dependencies(
    ref: YamlRef | undefined,
    service: string,
    names: readonly string[],
  ): ComposeDependency[] {
    if (!ref || ref.kind === "empty") return [];
    if (!this.expect(ref, ["list", "map"], `${service}.depends_on`)) return [];
    const found = new Map<string, ComposeDependency>();
    const add = (
      name: string,
      line: number,
      condition: DependencyCondition,
      required: boolean,
    ) => {
      if (name === service)
        this.error(
          line,
          `"${service}" không thể phụ thuộc vào chính nó.`,
          "Xóa dòng này.",
        );
      else if (!names.includes(name)) {
        if (!required) {
          this.warn(
            line,
            `Service "${name}" không có trong file nên bị bỏ qua vì required: false.`,
          );
          return;
        }
        const guess = closest(name, names);
        this.error(
          line,
          `"${service}" phụ thuộc vào "${name}", nhưng không có service nào tên như vậy.`,
          guess
            ? `Có phải bạn muốn viết "${guess}"?`
            : "Thêm service này hoặc xóa khỏi depends_on.",
        );
      } else found.set(name, { service: name, condition, required });
    };
    for (const item of ref.items) {
      if (item.text === null)
        this.expect(item, ["scalar"], `${service}.depends_on`);
      else add(item.text, item.line, "service_started", true);
    }
    for (const { key, line, value } of ref.entries) {
      let condition: DependencyCondition = "service_started";
      if (value.kind !== "empty" && !this.expect(value, ["map"], key)) continue;
      for (const entry of value.entries) {
        const text = entry.value.text ?? "";
        if (entry.key === "condition") {
          if (CONDITIONS.includes(text as DependencyCondition))
            condition = text as DependencyCondition;
          else {
            const guess = closest(text, CONDITIONS);
            this.error(
              entry.line,
              `Điều kiện "${text.slice(0, 60)}" không tồn tại.`,
              guess
                ? `Có phải bạn muốn viết "${guess}"?`
                : `Dùng một trong: ${CONDITIONS.join(", ")}.`,
            );
          }
        } else if (entry.key === "restart")
          this.ignore(
            entry.line,
            `${service}.depends_on.${key}.restart bị bỏ qua.`,
          );
        else if (entry.key !== "required")
          this.unknownKey(entry.key, entry.line, `depends_on.${key}`, [
            "condition",
            "restart",
            "required",
          ]);
      }
      add(key, line, condition, value.get("required")?.flag !== false);
    }
    return [...found.values()];
  }

  private healthcheck(ref: YamlRef | undefined, service: string) {
    if (!ref || ref.kind === "empty") return false;
    if (!this.expect(ref, ["map"], `${service}.healthcheck`)) return false;
    const keys = [
      "test",
      "interval",
      "timeout",
      "retries",
      "start_period",
      "start_interval",
      "disable",
    ];
    for (const { key, line } of ref.entries)
      if (!keys.includes(key) && !key.startsWith("x-"))
        this.unknownKey(key, line, `${service}.healthcheck`, keys);
    if (ref.get("disable")?.flag) return false;
    const test = ref.get("test");
    if (!test || test.kind === "empty") {
      this.warn(
        ref.line,
        `Healthcheck của "${service}" không có test nên bị bỏ qua.`,
        'Thêm test, ví dụ ["CMD", "pg_isready"].',
      );
      return false;
    }
    if (!this.expect(test, ["list", "scalar"], `${service}.healthcheck.test`))
      return false;
    if (test.kind === "list") {
      const first = test.items[0]?.text;
      if (first === "NONE") return false;
      if (first !== "CMD" && first !== "CMD-SHELL") {
        this.error(
          test.line,
          "Danh sách test phải bắt đầu bằng NONE, CMD hoặc CMD-SHELL.",
          `Thêm "CMD" vào đầu danh sách.`,
        );
        return false;
      }
    }
    if (ref.entries.some(({ key }) => keys.slice(1, 6).includes(key)))
      this.ignore(
        ref.line,
        `Các mốc thời gian trong healthcheck của "${service}" bị bỏ qua. Bài chỉ mô phỏng đạt hoặc không đạt.`,
      );
    return true;
  }

  service(
    name: string,
    line: number,
    ref: YamlRef,
    names: readonly string[],
    networks: readonly ComposeResource[],
    volumes: readonly ComposeResource[],
  ): ComposeService | null {
    if (!NAME.test(name))
      this.error(
        line,
        `Tên service "${name.slice(0, 40)}" có ký tự không hợp lệ.`,
        "Chỉ dùng chữ không dấu, số, dấu chấm, gạch dưới và gạch ngang.",
      );
    else if (name in {})
      this.error(line, `Bài không hỗ trợ service tên "${name}".`);
    if (ref.kind === "empty") {
      this.error(
        line,
        `Service "${name}" chưa có nội dung.`,
        "Thêm image hoặc build, thụt lề sâu hơn tên service.",
      );
      return null;
    }
    if (!this.expect(ref, ["map"], `Service "${name}"`)) return null;
    for (const { key, line: at } of ref.entries) {
      if (SERVICE_KEYS.includes(key) || key.startsWith("x-")) continue;
      const effect = IGNORED_WITH_EFFECT[key];
      if (effect) this.ignore(at, `${name}: ${effect}`);
      else if (SERVICE_IGNORED.includes(key))
        this.ignore(at, `${name}.${key} không ảnh hưởng tới sơ đồ.`);
      else
        this.unknownKey(key, at, `Service "${name}"`, [
          ...SERVICE_KEYS,
          ...SERVICE_IGNORED,
          ...Object.keys(IGNORED_WITH_EFFECT),
        ]);
    }

    const image = ref.get("image")?.text ?? null;
    const build = ref.get("build");
    const builds = build !== undefined && build.kind !== "empty";
    if (!image && !builds && !ref.get("extends"))
      this.error(
        line,
        `Service "${name}" thiếu cả image lẫn build.`,
        "Thêm image, ví dụ image: nginx:1.27, hoặc build: . nếu có Dockerfile.",
      );

    const mode = ref.get("network_mode");
    const networkMode = mode?.text ?? null;
    const attached = ref.get("networks");
    if (mode && networkMode && attached)
      this.error(
        mode.line,
        `"${name}" không thể vừa có network_mode vừa có networks.`,
        "Giữ lại một trong hai.",
      );
    if (mode && networkMode && networkMode !== "none")
      this.ignore(
        mode.line,
        `network_mode: ${networkMode.slice(0, 40)} của "${name}" chưa được mô phỏng. Sơ đồ không vẽ kết nối nào cho service này.`,
      );
    let joined: string[] = [];
    if (attached && attached.kind !== "empty") {
      if (this.expect(attached, ["list", "map"], `${name}.networks`)) {
        const wanted = [
          ...attached.items.map((item) => ({
            key: item.text ?? "",
            line: item.line,
          })),
          ...attached.entries,
        ];
        for (const { key, line: at } of wanted) {
          if (key === "default" || networks.some((net) => net.name === key))
            joined.push(key);
          else {
            const guess = closest(
              key,
              networks.map((net) => net.name),
            );
            this.error(
              at,
              `"${name}" dùng network "${key}" chưa được khai báo.`,
              guess
                ? `Có phải bạn muốn dùng "${guess}"?`
                : `Thêm "${key}:" vào khối networks ở cấp ngoài cùng.`,
            );
          }
        }
        for (const { key, value } of attached.entries)
          for (const option of value.entries)
            this.ignore(
              option.line,
              `${name}.networks.${key}.${option.key} bị bỏ qua.`,
            );
      }
    } else if (!networkMode) joined = ["default"];

    const mounts = ref.get("volumes");
    const usable =
      mounts &&
      mounts.kind !== "empty" &&
      this.expect(mounts, ["list"], `${name}.volumes`);
    return {
      name,
      line,
      image,
      builds,
      ports: this.ports(ref.get("ports"), name),
      networks: [...new Set(joined)],
      networkMode,
      dependsOn: this.dependencies(ref.get("depends_on"), name, names),
      healthcheck: this.healthcheck(ref.get("healthcheck"), name),
      mounts: usable
        ? mounts.items.flatMap(
            (item) =>
              this.mount(
                item,
                name,
                volumes.map((volume) => volume.name),
              ) ?? [],
          )
        : [],
      profiles: this.strings(ref.get("profiles"), `${name}.profiles`),
    };
  }

  /** Rules that need more than one service. */
  relations(root: YamlRef, services: readonly ComposeService[]) {
    const lineOf = (service: string, key: string) =>
      root
        .get("services")
        ?.get(service)
        ?.entries.find((entry) => entry.key === key)?.line ?? 1;
    const cycle = findCycle(services);
    if (cycle)
      this.error(
        lineOf(cycle[0]!, "depends_on"),
        `Các service chờ nhau thành vòng: ${cycle.join(" → ")}. Không service nào khởi động được.`,
        "Bỏ một chiều phụ thuộc trong vòng này.",
      );
    const taken: { port: ComposePort; service: string }[] = [];
    for (const service of services) {
      for (const port of service.ports) {
        if (port.host === null) continue;
        const clash = taken.find((other) => portsClash(other.port, port));
        if (clash)
          this.error(
            lineOf(service.name, "ports"),
            `Cổng ${port.host} trên máy đã được "${clash.service}" dùng. "${service.name}" sẽ không khởi động được.`,
            `Đổi cổng bên trái, ví dụ "${Math.min(port.host + 1, 65535)}:${port.container}".`,
          );
        taken.push({ port, service: service.name });
      }
      for (const dependency of service.dependsOn) {
        const target = services.find(({ name }) => name === dependency.service);
        if (!target) continue;
        if (dependency.condition === "service_healthy" && !target.healthcheck)
          this.warn(
            lineOf(service.name, "depends_on"),
            `"${service.name}" chờ "${target.name}" khỏe mạnh, nhưng file không khai báo healthcheck cho "${target.name}".`,
            `Thêm healthcheck cho "${target.name}". Nếu image đã có sẵn HEALTHCHECK, bài không đọc được phần đó.`,
          );
        if (
          dependency.required &&
          target.profiles.length &&
          !service.profiles.some((profile) => target.profiles.includes(profile))
        )
          this.error(
            lineOf(service.name, "depends_on"),
            `"${service.name}" cần "${target.name}", nhưng "${target.name}" nằm trong profile không được bật cùng.`,
            `Bỏ profiles của "${target.name}", hoặc đặt cả hai vào cùng một profile.`,
          );
      }
    }
  }
}

export function portsClash(a: ComposePort, b: ComposePort) {
  const any = (ip: string | null) => !ip || ip === "0.0.0.0" || ip === "[::]";
  return (
    a.host !== null &&
    a.host === b.host &&
    a.protocol === b.protocol &&
    (any(a.ip) || any(b.ip) || a.ip === b.ip)
  );
}

export function parseCompose(source: string): ComposeParseResult {
  if (new TextEncoder().encode(source).length > COMPOSE_LIMITS.bytes)
    return {
      project: null,
      diagnostics: [
        {
          severity: "error",
          line: 1,
          message: "File lớn hơn 64 KB nên bài không đọc.",
          fix: "Chỉ giữ lại các service bạn muốn xem.",
        },
      ],
    };
  const file = new YamlFile(source);
  const reader = new ComposeReader(file);
  if (file.diagnostics.length) return finish(reader, null);

  const { root } = file;
  if (root.kind !== "map") {
    reader.error(
      1,
      source.trim()
        ? "File này không phải là cấu hình Compose."
        : "File đang trống.",
      "Bắt đầu bằng services: ở đầu dòng.",
    );
    return finish(reader, null);
  }
  for (const { key, line } of root.entries) {
    if (key === "version")
      reader.warn(
        line,
        "Khóa version đã lỗi thời và Compose bỏ qua nó.",
        "Xóa dòng version.",
      );
    else if (TOP_LEVEL_IGNORED.includes(key))
      reader.ignore(
        line,
        key === "include"
          ? "include bị bỏ qua. Bài chỉ đọc một file."
          : `${key} bị bỏ qua.`,
      );
    else if (!TOP_LEVEL.includes(key) && !key.startsWith("x-"))
      if (
        SERVICE_KEYS.includes(key) ||
        root.entries.length === 1 ||
        !root.get("services")
      )
        reader.error(
          line,
          `"${key}" không được đặt ở cấp ngoài cùng.`,
          closest(key, TOP_LEVEL)
            ? `Có phải bạn muốn viết "${closest(key, TOP_LEVEL)}"?`
            : `Đặt "${key}" bên trong khối services.`,
        );
      else reader.unknownKey(key, line, "File Compose", TOP_LEVEL);
  }
  const block = root.get("services");
  if (!block || block.kind === "empty") {
    if (!reader.diagnostics.some(({ severity }) => severity === "error"))
      reader.error(
        block?.line ?? 1,
        "File chưa khai báo service nào.",
        "Thêm khối services với ít nhất một service.",
      );
    return finish(reader, null);
  }
  if (!reader.expect(block, ["map"], "services")) return finish(reader, null);

  const networks = reader.resources(root, "networks");
  const volumes = reader.resources(root, "volumes");
  const entries = block.entries;
  const over = (
    [
      ["services", entries.length],
      ["networks", networks.length],
      ["volumes", volumes.length],
    ] as const
  ).filter(([key, count]) => count > COMPOSE_LIMITS[key]);
  if (over.length) {
    for (const [key, count] of over)
      reader.error(
        root.get(key)?.line ?? 1,
        `File có ${count} ${key}, bài hỗ trợ tối đa ${COMPOSE_LIMITS[key]}.`,
        "Chỉ giữ lại phần bạn muốn xem.",
      );
    return finish(reader, null);
  }
  const names = entries.map(({ key }) => key);
  const services = entries.flatMap(
    ({ key, line, value }) =>
      reader.service(key, line, value, names, networks, volumes) ?? [],
  );
  reader.relations(root, services);
  if (
    !networks.some(({ name }) => name === "default") &&
    services.some((service) => service.networks.includes("default"))
  )
    networks.unshift({ name: "default", external: false });
  return finish(reader, { services, networks, volumes });
}

function finish(
  { diagnostics }: ComposeReader,
  project: ComposeParseResult["project"],
): ComposeParseResult {
  const rank = { error: 0, warning: 1, ignored: 2 };
  const unique = new Map(
    diagnostics.map((item) => [`${item.line}:${item.message}`, item]),
  );
  const sorted = [...unique.values()].sort(
    (a, b) => rank[a.severity] - rank[b.severity] || a.line - b.line,
  );
  return {
    project: sorted.some(({ severity }) => severity === "error")
      ? null
      : project,
    diagnostics: sorted,
  };
}
