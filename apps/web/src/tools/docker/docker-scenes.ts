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
  activePortOwner,
  DOCKER_LESSON_IMAGE,
  type DockerState,
  type HostPort,
} from "./docker-state";

type Container = DockerState["containers"][number];
const STATUS: Record<Container["status"], readonly [string, Tone]> = {
  created: ["Đã tạo, chưa chạy", "neutral"],
  running: ["Đang chạy", "ok"],
  exited: ["Đã dừng", "off"],
};
export const nodeId = (container: Pick<Container, "id">) =>
  `container:${container.id}`;

function lifecycleActions({ name, status }: Container) {
  return status === "running"
    ? [{ label: `Dừng ${name}`, command: `docker stop ${name}` }]
    : [
        { label: `Chạy ${name}`, command: `docker start ${name}` },
        { label: `Xóa ${name}`, command: `docker rm ${name}` },
      ];
}

function lifecycleNarration({ event }: Moment<DockerState>) {
  const name = String(event?.payload.name ?? "");
  switch (event?.type) {
    case "docker.image.pulled":
      return "Image được tải từ registry về kho cục bộ. Nó mới là khuôn mẫu, chưa có gì chạy.";
    case "docker.image.removed":
      return "Image rời khỏi kho cục bộ. Lần chạy sau sẽ phải tải lại.";
    case "docker.container.created":
      return `Docker tạo ${name} từ image: một lớp ghi riêng nằm trên các lớp chỉ đọc. Tiến trình chính chưa chạy.`;
    case "docker.container.started":
      return `Tiến trình chính của ${name} bắt đầu chạy. Container sống chừng nào tiến trình này còn sống.`;
    case "docker.container.stopped":
      return `Tiến trình chính của ${name} đã kết thúc. Container và lớp ghi của nó vẫn còn trên máy.`;
    case "docker.container.removed":
      return `${name} cùng lớp ghi của nó bị xóa. Image không bị ảnh hưởng.`;
    case "docker.network.created":
      return "Mạng lab là mạng do bạn tạo. Container nối vào đây tìm được nhau theo tên.";
    case "docker.network.connected":
      return `${name} có thêm một card mạng nối vào lab. Kết nối cũ tới bridge vẫn giữ nguyên.`;
    case "docker.volume.created":
      return "Volume notes nằm ngoài mọi container, nên vòng đời của nó tách biệt.";
    case "docker.volume.removed":
      return "Volume notes và dữ liệu bên trong đã bị xóa.";
    case "docker.container.written":
      return `${name} ghi vào lớp ghi của chính nó, vì không gắn volume nào. Xóa container thì ghi chú mất theo.`;
    case "docker.volume.written":
      return `${name} ghi vào /data. Dữ liệu nằm trong volume notes, không nằm trong lớp ghi của container.`;
    default:
      return null;
  }
}

export function dockerLifecycleScene(moment: Moment<DockerState>): Scene {
  const { state, before, event } = moment;
  const hasImage = state.images.length > 0;
  const removed = before.containers.filter(
    ({ id }) => !state.containers.some((entry) => entry.id === id),
  );
  const containers = [...state.containers, ...removed];
  const nodes: SceneNode[] = [
    {
      id: "registry",
      icon: "registry",
      title: "Registry",
      status: "Có busybox",
      tone: "neutral",
      lane: 0,
      explanation:
        "Registry lưu image để nhiều máy cùng tải. Docker chỉ hỏi tới đây khi kho cục bộ thiếu image.",
    },
    {
      id: "image",
      icon: "image",
      title: hasImage ? "busybox" : "Kho cục bộ",
      status: hasImage ? "Thẻ 1.37.0" : "Đang trống",
      tone: hasImage ? "ok" : "off",
      lane: 1,
      explanation: hasImage
        ? "Image là các lớp chỉ đọc. Mọi container tạo từ nó dùng chung các lớp này."
        : "Chưa có image nào trên máy. docker run sẽ tự tải nếu cần.",
      facts: [["Image của bài", DOCKER_LESSON_IMAGE]],
      actions: hasImage
        ? [
            {
              label: "Chạy container mới",
              command: `docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600`,
            },
          ]
        : [
            {
              label: "Tải image",
              command: `docker pull ${DOCKER_LESSON_IMAGE}`,
            },
          ],
    },
    ...containers.map((container): SceneNode => {
      const gone = removed.includes(container);
      const [status, tone] = STATUS[container.status];
      return {
        id: nodeId(container),
        icon: "container",
        title: container.name,
        status: gone ? "Đã xóa" : status,
        tone: gone ? "off" : tone,
        lane: 2,
        tags: [container.id],
        explanation: gone
          ? "Container không còn trên máy ở bước này."
          : container.status === "exited"
            ? "Container đã dừng nhưng chưa mất. docker start chạy lại đúng container này."
            : container.status === "running"
              ? "Tiến trình chính đang chạy trong môi trường cô lập."
              : "Container đã có cấu hình và lớp ghi, chỉ chờ chạy tiến trình chính.",
        actions: gone ? [] : lifecycleActions(container),
      };
    }),
  ];
  const changed = containers.find(({ id }) => id === event?.payload.id);
  const flows: SceneFlow[] = [];
  if (event?.type === "docker.image.pulled")
    flows.push({
      path: ["registry", "image"],
      label: "pull",
      outcome: "delivered",
      description: "Các lớp của image đi từ registry về máy.",
    });
  if (event?.type === "docker.container.created" && changed)
    flows.push({
      path: ["image", nodeId(changed)],
      label: "create",
      outcome: "delivered",
      description: `Image làm mẫu để tạo ${changed.name}.`,
    });
  return {
    layout: "lanes",
    cardWidth: 164,
    lanes: ["Trên internet", "Image trên máy", "Container trên máy"],
    nodes,
    edges: [
      {
        id: "pull",
        from: "registry",
        to: "image",
        arrow: true,
        dashed: !hasImage,
        tone: hasImage ? "ok" : "off",
        description: "docker pull tải image từ registry về máy.",
      },
      ...containers.map((container) => ({
        id: `from:${container.id}`,
        from: "image",
        to: nodeId(container),
        arrow: true,
        tone: "neutral" as const,
        description: `${container.name} được tạo từ image này.`,
      })),
    ],
    flows,
    narration:
      lifecycleNarration(moment) ??
      narrateRun(
        moment,
        "Bấm vào Kho cục bộ để tải image, hoặc chạy docker run để thấy cả quá trình.",
      ),
  };
}

const busId = (network: string) => `network:${network}`;

export function dockerResourcesScene(moment: Moment<DockerState>): Scene {
  const { state, event, run } = moment;
  const { containers } = state;
  const networks = (["bridge", "lab"] as const).filter(
    (name) =>
      (name === "lab" && state.labNetwork) ||
      name === "bridge" ||
      containers.some(({ resources }) => resources?.networks.includes(name)),
  );
  const nodes: SceneNode[] = [
    {
      id: "host",
      icon: "browser",
      title: "Máy của bạn",
      status: "127.0.0.1",
      tone: "active",
      lane: 0,
      explanation:
        "Từ đây bạn chỉ vào được container qua cổng đã công bố bằng -p. Tên container không dùng được ở ngoài mạng Docker.",
      actions: [{ label: "Gọi cổng 8080", command: "probe host 8080" }],
    },
    ...containers.map((container, index): SceneNode => {
      const [status, tone] = STATUS[container.status];
      const other = containers.find(
        ({ id, status: s }) => id !== container.id && s === "running",
      );
      return {
        id: nodeId(container),
        icon: "container",
        title: container.name,
        status,
        tone,
        lane: index + 1,
        explanation:
          container.status === "running"
            ? "Container dùng tên để gọi container khác khi cả hai cùng nối vào lab."
            : "Container không chạy nên không nhận kết nối nào, dù cấu hình mạng vẫn còn.",
        facts: [
          ["Mạng", container.resources?.networks.join(", ") ?? "Không có"],
          [
            "Cổng công bố",
            container.resources?.hostPort
              ? `127.0.0.1:${container.resources.hostPort} → 80`
              : "Không có",
          ],
          ...(container.ownNote === undefined
            ? []
            : [["Ghi chú trong container", container.ownNote] as const]),
        ],
        actions: [
          ...(other
            ? [
                {
                  label: `Gọi ${other.name}`,
                  command: `probe container ${container.name} ${other.name}`,
                },
              ]
            : []),
          ...(state.labNetwork &&
          container.status === "running" &&
          !container.resources?.networks.includes("lab")
            ? [
                {
                  label: "Nối vào lab",
                  command: `docker network connect lab ${container.name}`,
                },
              ]
            : []),
          ...lifecycleActions(container),
        ],
      };
    }),
    ...networks.map((name): SceneNode => {
      const members = containers.filter(({ resources }) =>
        resources?.networks.includes(name),
      );
      return {
        id: busId(name),
        icon: "network",
        shape: "bus",
        title: name,
        status: `${members.length} container`,
        tone: name === "lab" ? "ok" : "neutral",
        explanation:
          name === "lab"
            ? "Mạng bridge do bạn tạo có DNS riêng, nên container gọi nhau bằng tên được."
            : "Mạng bridge mặc định không có DNS theo tên container.",
      };
    }),
  ];
  if (state.notesVolume)
    nodes.push({
      id: "volume",
      icon: "volume",
      title: "notes",
      status: state.notesVolume.text === null ? "Còn trống" : "Có dữ liệu",
      tone: state.notesVolume.text === null ? "neutral" : "ok",
      lane: STORAGE_LANE,
      explanation:
        "Dữ liệu ở đây còn nguyên khi container bị xóa. Container mới gắn cùng volume sẽ đọc lại được.",
      facts: [["Nội dung", state.notesVolume.text ?? "Chưa ghi gì"]],
    });
  const edges: SceneEdge[] = containers.flatMap((container) => {
    const { name, resources, status } = container;
    const from = nodeId(container);
    const running = status === "running";
    return [
      ...(resources?.networks ?? []).map(
        (network): SceneEdge => ({
          id: `${from}-${network}`,
          from,
          to: busId(network),
          tone: running ? "neutral" : "off",
          description: `${name} nối vào mạng ${network}.`,
        }),
      ),
      ...(resources?.hostPort
        ? [
            {
              id: `${from}-port`,
              from: "host",
              to: from,
              arrow: true,
              dashed: !running,
              tone: running ? ("ok" as const) : ("off" as const),
              label: `${resources.hostPort}→80`,
              description: `Cổng ${resources.hostPort} trên máy ${running ? "dẫn" : "chưa dẫn"} vào cổng 80 của ${name}.`,
            },
          ]
        : []),
      ...(resources?.mountsNotes && state.notesVolume
        ? [
            {
              id: `${from}-notes`,
              from,
              to: "volume",
              dashed: true,
              description: `${name} gắn volume notes tại /data.`,
            },
          ]
        : []),
    ];
  });

  const flows: SceneFlow[] = [];
  let narration = lifecycleNarration(moment);
  const byName = (name: string | undefined) =>
    containers.find((entry) => entry.name === name);
  const [command, kind, first, second] = readOnlyCommand(moment);
  const failed = run?.result.status === "failed";
  if (command === "probe" && kind === "host") {
    const port = Number(first) as HostPort;
    const target =
      activePortOwner(state, port) ??
      containers.find(({ resources }) => resources?.hostPort === port);
    if (target)
      flows.push({
        path: ["host", nodeId(target)],
        label: `:${port}`,
        outcome: failed ? "blocked" : "delivered",
        description: failed
          ? `${target.name} không chạy nên cổng ${port} không dẫn tới đâu.`
          : `Yêu cầu tới cổng ${port} được chuyển vào ${target.name}.`,
      });
    if (!failed && target)
      narration = `Docker chuyển kết nối từ 127.0.0.1:${port} vào cổng 80 của ${target.name}. Đường này không cần mạng lab.`;
  }
  if (command === "probe" && kind === "container") {
    const from = byName(first);
    const to = byName(second);
    if (from && to) {
      const own = from.resources?.networks ?? [];
      const shared = failed ? undefined : "lab";
      flows.push({
        path: shared
          ? [nodeId(from), busId(shared), nodeId(to)]
          : [nodeId(from), busId(own.at(-1) ?? "bridge")],
        label: second!,
        outcome: failed ? "blocked" : "delivered",
        description: failed
          ? `${from.name} không tìm được tên ${to.name}.`
          : `${from.name} gọi ${to.name} qua mạng lab.`,
      });
      if (!failed)
        narration = `DNS của mạng lab trả địa chỉ của ${to.name}, rồi ${from.name} kết nối thẳng tới đó.`;
    }
  }
  const noteOwner =
    event?.type === "docker.volume.written"
      ? byName(String(event.payload.name))
      : command === "note" && !failed
        ? byName(first)
        : undefined;
  if (noteOwner && state.notesVolume) {
    const reading = kind === "read";
    const path = [nodeId(noteOwner), "volume"];
    flows.push({
      path: reading ? path.reverse() : path,
      label: reading ? "đọc" : "ghi",
      outcome: "delivered",
      description: `${noteOwner.name} ${reading ? "đọc từ" : "ghi vào"} volume notes.`,
    });
    if (reading)
      narration = `${noteOwner.name} đọc lại dữ liệu từ volume, kể cả khi container đã ghi nó không còn nữa.`;
  }
  return {
    layout: "bus",
    cardWidth: 164,
    nodes,
    edges,
    flows,
    narration:
      narration ??
      narrateRun(
        moment,
        "Tạo mạng lab rồi chạy web và client để thấy thanh mạng nối các container với nhau.",
      ),
  };
}
