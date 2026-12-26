import { narrateRun, readOnlyCommand } from "../../visualization/moment";
import type {
  Scene,
  SceneEdge,
  SceneFlow,
  SceneNode,
  Tone,
} from "../../visualization/scene";
import { STORAGE_LANE } from "../../visualization/scene-layout";
import type { Moment } from "../../visualization/tool-module";
import {
  formatPort,
  startOrder,
  type ComposeDependency,
  type ComposeService,
} from "./compose-model";
import { resolveProbe } from "./compose-commands";
import {
  findService,
  impacts,
  isJob,
  isUp,
  sharedNetworks,
  type ComposeState,
  type ContainerStatus,
  type Impact,
} from "./compose-state";

const STATUS: Record<ContainerStatus, readonly [string, Tone]> = {
  created: ["Đang chờ", "warn"],
  running: ["Đang chạy", "ok"],
  healthy: ["Chạy, khỏe mạnh", "ok"],
  unhealthy: ["Không khỏe", "error"],
  completed: ["Xong, mã thoát 0", "neutral"],
  crashed: ["Đã thoát, mã lỗi 1", "error"],
  stopped: ["Đã dừng", "off"],
};

const CONDITION_TEXT = {
  service_started: "chạy",
  service_healthy: "khỏe",
  service_completed_successfully: "xong",
} as const;

export function statusText(status: ContainerStatus | undefined) {
  return status ? STATUS[status][0] : "Chưa tạo";
}

export const serviceId = (name: string) => `service:${name}`;
const networkId = (name: string) => `network:${name}`;
const volumeId = (name: string) => `volume:${name}`;

function dependencyMet(state: ComposeState, dependency: ComposeDependency) {
  const status = state.containers[dependency.service];
  if (dependency.condition === "service_healthy") return status === "healthy";
  if (dependency.condition === "service_completed_successfully")
    return status === "completed";
  return isUp(state, dependency.service) || status === "completed";
}

function impactSentence({ service, cause, via }: Impact) {
  return cause === via
    ? `${service} vẫn chạy nhưng không dùng được ${cause}`
    : `${service} bị ảnh hưởng gián tiếp vì ${via} đang thiếu ${cause}`;
}

function explain(
  state: ComposeState,
  service: ComposeService,
  impact: Impact | undefined,
) {
  const status = state.containers[service.name];
  if (impact)
    return `${impactSentence(impact)}. Docker không tự dừng ${service.name}. Ứng dụng phải tự xử lý lỗi kết nối.`;
  switch (status) {
    case undefined:
      return service.profiles.length
        ? `Service này thuộc profile ${service.profiles.join(", ")}, nên docker compose up không tự chạy nó.`
        : "Chưa có container. Chạy docker compose up -d để tạo.";
    case "created": {
      const waiting = service.dependsOn.filter(
        (dependency) => !dependencyMet(state, dependency),
      );
      return waiting.length
        ? `Container đã có nhưng chưa chạy vì còn chờ ${waiting.map((item) => `${item.service} ${CONDITION_TEXT[item.condition]}`).join(", ")}.`
        : "Container đã có và sắp được khởi động.";
    }
    case "running":
      return service.healthcheck
        ? "Tiến trình chính đã chạy, healthcheck chưa có kết quả."
        : "Tiến trình chính đã chạy. Không có healthcheck, nên Docker không biết ứng dụng đã sẵn sàng hay chưa.";
    case "healthy":
      return "Tiến trình chính đang chạy và healthcheck đạt.";
    case "unhealthy":
      return "Tiến trình chính vẫn chạy nhưng healthcheck không đạt. Service nào chờ service_healthy sẽ không khởi động được.";
    case "completed":
      return "Tác vụ này chạy một lần rồi thoát với mã 0. Service chờ nó giờ có thể khởi động.";
    case "crashed":
      return "Ứng dụng tự thoát vì service nó cần chưa trả lời. Container vẫn còn đó để bạn xem log.";
    case "stopped":
      return "Container còn đó nhưng tiến trình đã dừng. Tên của nó không còn trả lời trên mạng.";
  }
}

function actions(state: ComposeState, service: ComposeService) {
  const { name, ports, networks } = service;
  const up = isUp(state, name);
  const other = state.project.services.find(
    (candidate) =>
      candidate.name !== name &&
      service.dependsOn.some((item) => item.service === candidate.name),
  );
  const published = ports.find(({ host }) => host !== null);
  const removable = networks.find((network) => network !== "default");
  return [
    up
      ? { label: `Tắt ${name}`, command: `docker compose stop ${name}` }
      : { label: `Bật ${name}`, command: `docker compose up -d ${name}` },
    ...(up && service.healthcheck
      ? [
          state.failing.includes(name)
            ? { label: "Cho healthcheck đạt", command: `health pass ${name}` }
            : { label: "Làm hỏng healthcheck", command: `health fail ${name}` },
        ]
      : []),
    ...(other
      ? [{ label: `Gọi ${other.name}`, command: `probe ${name} ${other.name}` }]
      : []),
    ...(published && published.host! < 65535
      ? [
          {
            label: `Đổi cổng ${published.host} → ${published.host! + 1}`,
            command: `change port ${name} ${published.host} ${published.host! + 1}`,
          },
        ]
      : []),
    ...(removable
      ? [
          {
            label: `Bỏ network ${removable}`,
            command: `change network ${name} remove ${removable}`,
          },
        ]
      : []),
  ];
}

function narrate({ event, state, before }: Moment<ComposeState>) {
  if (!event) return null;
  const { service, network, volume, dependency, from, to } = event.payload;
  const name = String(service);
  switch (event.type) {
    case "compose.network.created":
      return `Compose tạo network ${String(network)} trước, để container có chỗ nối vào.`;
    case "compose.network.removed":
      return `Network ${String(network)} được gỡ vì không còn container nào dùng.`;
    case "compose.volume.created":
      return `Volume ${String(volume)} được tạo một lần và giữ lại qua các lần chạy sau.`;
    case "compose.volume.removed":
      return `Volume ${String(volume)} bị xóa cùng toàn bộ dữ liệu, vì bạn đã thêm -v.`;
    case "compose.service.created": {
      const waits = findService(state, name)?.dependsOn ?? [];
      return waits.length
        ? `Container ${name} đã được tạo nhưng chưa chạy. Nó còn chờ ${waits.map((item) => `${item.service} ${CONDITION_TEXT[item.condition]}`).join(", ")}.`
        : `Container ${name} đã được tạo. Nó không chờ service nào nên sẽ chạy trong lượt đầu.`;
    }
    case "compose.service.started": {
      const waits = findService(state, name)?.dependsOn ?? [];
      return waits.length
        ? `Mọi điều kiện trong depends_on đã đạt, nên ${name} được khởi động.`
        : `${name} không phụ thuộc ai nên khởi động ngay.`;
    }
    case "compose.service.healthy":
      return `Healthcheck của ${name} đạt. Service nào chờ ${name} khỏe mạnh giờ có thể chạy.`;
    case "compose.service.unhealthy":
      return `Healthcheck của ${name} không đạt. Tiến trình vẫn chạy, nhưng Docker coi ${name} là không khỏe.`;
    case "compose.service.completed":
      return `${name} làm xong việc và thoát với mã 0. Đây là điều service_completed_successfully chờ đợi.`;
    case "compose.service.blocked":
      return event.payload.reason === "no-healthcheck"
        ? `${name} không khởi động được. Nó chờ ${String(dependency)} khỏe mạnh, nhưng file không khai báo healthcheck cho ${String(dependency)}.`
        : `${name} không khởi động được vì healthcheck của ${String(dependency)} không đạt.`;
    case "compose.service.crashed":
      return `${name} vừa chạy đã gọi ${String(dependency)}, nhưng ${String(dependency)} chưa sẵn sàng. Ứng dụng không thử lại nên thoát với mã lỗi 1.`;
    case "compose.retry.changed":
      return event.payload.on
        ? `Từ giờ ${name} sẽ thử lại khi service nó cần chưa trả lời.`
        : `Từ giờ ${name} thoát ngay nếu service nó cần chưa sẵn sàng.`;
    case "compose.condition.changed":
      return event.payload.condition === "service_healthy"
        ? `${name} giờ chờ tới khi ${String(dependency)} báo khỏe.`
        : `${name} giờ chỉ chờ ${String(dependency)} bắt đầu chạy, chưa chắc đã sẵn sàng.`;
    case "compose.service.stopped": {
      const already = new Set(impacts(before).map((item) => item.service));
      const hit = impacts(state)
        .filter((item) => !already.has(item.service))
        .sort((a, b) => Number(a.cause !== a.via) - Number(b.cause !== b.via));
      return hit.length
        ? `${name} đã dừng. ${hit.map(impactSentence).join(". ")}.`
        : `${name} đã dừng. Không service nào đang chạy phụ thuộc trực tiếp vào nó.`;
    }
    case "compose.service.removed":
      return `Container ${name} bị xóa. Dữ liệu trong named volume vẫn còn.`;
    case "compose.healthcheck.broken":
      return `Từ giờ healthcheck của ${name} sẽ không đạt.`;
    case "compose.healthcheck.fixed":
      return `Từ giờ healthcheck của ${name} sẽ đạt.`;
    case "compose.port.changed":
      return `Cổng trên máy của ${name} đổi từ ${String(from)} sang ${String(to)}. Cấu hình cổng gắn với container, nên Compose phải tạo lại container.`;
    case "compose.network.detached": {
      const current = findService(state, name)!;
      const lost = state.project.services
        .filter(
          (other) =>
            other.name !== name &&
            sharedNetworks(findService(before, name)!, other).length > 0 &&
            !sharedNetworks(current, other).length,
        )
        .map((other) => other.name);
      return `${name} rời network ${String(network)}. ${lost.length ? `Nó không còn gọi được ${lost.join(", ")} theo tên.` : "Nó vẫn gọi được các service khác qua network còn lại."}`;
    }
    case "compose.network.attached":
      return network === "default"
        ? `${name} không còn khai báo network nào, nên Compose nối nó vào default.`
        : `${name} nối thêm vào network ${String(network)}.`;
    default:
      return null;
  }
}

export function composeScene(moment: Moment<ComposeState>): Scene {
  const { state, event } = moment;
  const { project } = state;
  const order = startOrder(project.services);
  const affected = new Map(impacts(state).map((item) => [item.service, item]));
  const publishes = project.services.some(({ ports }) => ports.length);

  const nodes: SceneNode[] = [];
  if (publishes)
    nodes.push({
      id: "host",
      icon: "browser",
      title: "Máy của bạn",
      status: "gọi qua cổng",
      tone: "active",
      lane: -1,
      explanation:
        "Từ ngoài, bạn chỉ vào được service có ports. Các service gọi nhau bên trong thì không cần ports.",
      actions: project.services.flatMap(({ ports }) =>
        ports.flatMap(({ host, protocol }) =>
          host === null || protocol === "udp"
            ? []
            : [{ label: `Mở cổng ${host}`, command: `probe host ${host}` }],
        ),
      ),
    });
  for (const service of project.services) {
    const { name } = service;
    const status = state.containers[name];
    const impact = affected.get(name);
    const [text, tone] = status
      ? STATUS[status]
      : (["Chưa tạo", "off"] as const);
    // Entry points sit next to the host, what they need sits further right.
    nodes.push({
      id: serviceId(name),
      icon: "container",
      title: name,
      status: impact ? `Thiếu ${impact.cause}` : text,
      tone: impact ? "warn" : tone,
      lane: order.length - 1 - order.indexOf(name),
      tags: [
        `lượt ${order.indexOf(name) + 1}`,
        ...(isJob(project, name) ? ["chạy một lần"] : []),
        ...(service.networkMode ? [`mode ${service.networkMode}`] : []),
        ...(service.profiles.length ? [service.profiles.join(", ")] : []),
      ],
      explanation: explain(state, service, impact),
      facts: [
        [
          "Image",
          service.image ?? (service.builds ? "build từ Dockerfile" : "chưa rõ"),
        ],
        ["Network", service.networks.join(", ") || "không có"],
        ...(service.ports.length
          ? [["Cổng", service.ports.map(formatPort).join(", ")] as const]
          : []),
        ...service.mounts.map(
          ({ volume, path, target, readOnly }) =>
            [
              volume ? "Volume" : path ? "Thư mục máy" : "Volume ẩn danh",
              `${volume ?? path ?? ""}${volume || path ? " → " : ""}${target}${readOnly ? " (chỉ đọc)" : ""}`,
            ] as const,
        ),
      ],
      actions: actions(state, service),
    });
  }
  for (const { name, external } of project.networks) {
    const members = project.services.filter(({ networks }) =>
      networks.includes(name),
    );
    if (!members.length) continue;
    const exists = state.networks.includes(name);
    nodes.push({
      id: networkId(name),
      icon: "network",
      shape: "bus",
      title: name,
      status: external ? "có sẵn" : exists ? "network" : "chưa tạo",
      tone: exists ? "neutral" : "off",
      explanation: `Các service cắm vào đây gọi nhau bằng tên: ${members.map((service) => service.name).join(", ")}.`,
      facts: [["Số service", String(members.length)]],
    });
  }
  for (const { name, external } of project.volumes) {
    const users = project.services.filter(({ mounts }) =>
      mounts.some(({ volume }) => volume === name),
    );
    if (!users.length) continue;
    const exists = state.volumes.includes(name);
    nodes.push({
      id: volumeId(name),
      icon: "volume",
      title: name,
      status: external
        ? "Volume có sẵn"
        : exists
          ? "Volume đã tạo"
          : "Volume chưa tạo",
      tone: exists ? "ok" : "off",
      lane: STORAGE_LANE,
      explanation:
        "Dữ liệu nằm ngoài container. docker compose down giữ lại volume, chỉ down -v mới xóa.",
      facts: [["Dùng bởi", users.map((service) => service.name).join(", ")]],
    });
  }

  const edges: SceneEdge[] = project.services.flatMap((service) => {
    const { name } = service;
    const id = serviceId(name);
    const up = isUp(state, name);
    const volumes = new Set(
      service.mounts.flatMap(({ volume }) => volume ?? []),
    );
    return [
      ...(service.ports.length
        ? [
            {
              id: `ports:${name}`,
              from: "host",
              to: id,
              arrow: true,
              dashed: !up,
              tone: up ? ("ok" as const) : ("off" as const),
              label: service.ports.map(formatPort).slice(0, 2).join(" "),
              description: `Cổng ${service.ports.map(formatPort).join(", ")} dẫn từ máy vào ${name}${up ? "" : ", hiện chưa hoạt động"}.`,
            },
          ]
        : []),
      ...service.dependsOn.map((dependency): SceneEdge => {
        const met = dependencyMet(state, dependency);
        const word = CONDITION_TEXT[dependency.condition];
        return {
          id: `needs:${name}:${dependency.service}`,
          from: id,
          to: serviceId(dependency.service),
          arrow: true,
          dashed: true,
          tone: met ? "ok" : state.containers[name] ? "warn" : "neutral",
          label: `chờ ${word}`,
          description: `${name} chờ ${dependency.service} ${word}, ${met ? "điều kiện đang đạt" : "điều kiện chưa đạt"}.`,
        };
      }),
      ...service.networks.map((network) => ({
        id: `joins:${name}:${network}`,
        from: id,
        to: networkId(network),
        tone: up ? ("neutral" as const) : ("off" as const),
        description: `${name} nối vào network ${network}.`,
      })),
      ...[...volumes].map((volume) => ({
        id: `mounts:${name}:${volume}`,
        from: id,
        to: volumeId(volume),
        dashed: true,
        tone: up ? ("neutral" as const) : ("off" as const),
        description: `${name} lưu dữ liệu trong volume ${volume}.`,
      })),
    ];
  });

  const flows: SceneFlow[] = [];
  let probed: string | null = null;
  const [command, ...args] = readOnlyCommand(moment);
  const probe = command === "probe" ? resolveProbe(state, args) : null;
  if (probe) {
    probed = probe.message;
    const from = args[0] === "host" ? "host" : serviceId(args[0]!);
    if (probe.target) {
      const source = findService(state, args[0]!);
      // Without a shared network the call dies on the caller's own network.
      const own = source?.networks[0];
      const path =
        from === "host"
          ? [from, serviceId(probe.target)]
          : probe.network
            ? [from, networkId(probe.network), serviceId(probe.target)]
            : own
              ? [from, networkId(own)]
              : [from, serviceId(probe.target)];
      flows.push({
        path,
        label: args[1]!,
        outcome: probe.ok ? "delivered" : "blocked",
        description: probe.message,
      });
    }
  }
  if (event?.type === "compose.service.blocked")
    flows.push({
      path: [
        serviceId(String(event.payload.service)),
        serviceId(String(event.payload.dependency)),
      ],
      label: "chờ khỏe",
      outcome: "blocked",
      description: `${String(event.payload.service)} không chờ được ${String(event.payload.dependency)}.`,
    });

  return {
    layout: "bus",
    cardWidth: 148,
    ...(typeof event?.payload.service === "string"
      ? { focus: serviceId(event.payload.service) }
      : {}),
    nodes,
    edges,
    flows,
    narration:
      probed ??
      narrate(moment) ??
      narrateRun(
        moment,
        "Đây là cấu hình trước khi chạy. Bấm Chạy file này, hoặc nhập docker compose up -d, để xem từng bước khởi động.",
      ),
  };
}
