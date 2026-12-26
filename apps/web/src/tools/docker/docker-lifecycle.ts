import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
} from "@devvisual/simulation-core";

import { columns } from "../../visualization/tool-kit";
import {
  activePortOwner,
  CONTAINER_NAME,
  DOCKER_LESSON_IMAGE,
  failed,
  succeeded,
  type DockerRunSettings,
  type DockerState,
} from "./docker-state";
import {
  networkCommand,
  note,
  parseResourceRun,
  probe,
  volumeCommand,
} from "./docker-resources";

export {
  applyDockerEvent,
  DOCKER_LESSON_IMAGE,
  initialDockerState,
} from "./docker-state";
export type { DockerState } from "./docker-state";

const CONTAINER_LIMIT = 4;
const CREATION_LIMIT = 99;

function pullEvents(state: DockerState): DomainEvent[] {
  return state.images.includes(DOCKER_LESSON_IMAGE)
    ? []
    : [
        {
          type: "docker.image.pulled",
          payload: { image: DOCKER_LESSON_IMAGE },
        },
      ];
}

function runContainer(state: DockerState, args: readonly string[]) {
  const [detached, nameFlag, name, image, executable, seconds] = args;
  if (
    args.length !== 6 ||
    detached !== "-d" ||
    nameFlag !== "--name" ||
    !name ||
    !CONTAINER_NAME.test(name) ||
    executable !== "sleep" ||
    seconds !== "600"
  ) {
    return failed(
      state,
      "invalid_arguments",
      `Dùng docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600 với tên từ 1 đến 24 ký tự hợp lệ.`,
    );
  }
  return launchContainer(state, name, image);
}

function launchContainer(
  state: DockerState,
  name: string,
  image: string | undefined,
  settings?: DockerRunSettings,
) {
  if (image !== DOCKER_LESSON_IMAGE)
    return failed(
      state,
      "unsupported_image",
      `Bài này chỉ hỗ trợ image ${DOCKER_LESSON_IMAGE}.`,
    );
  if (state.containers.some((container) => container.name === name))
    return failed(
      state,
      "name_in_use",
      `docker: Error response from daemon: Conflict. The container name "/${name}" is already in use by container "${state.containers.find((entry) => entry.name === name)!.id}". Một container đã dùng tên này.`,
    );
  if (state.containers.length >= CONTAINER_LIMIT)
    return failed(
      state,
      "capacity",
      `Bài học lưu tối đa ${CONTAINER_LIMIT} container cùng lúc.`,
    );
  if (state.creations >= CREATION_LIMIT)
    return failed(
      state,
      "creation_limit",
      `Đã tạo ${CREATION_LIMIT} container. Hãy đặt lại phiên để tiếp tục.`,
    );
  if (settings?.network === "lab" && !state.labNetwork)
    return failed(
      state,
      "missing_network",
      "docker: Error response from daemon: network lab not found. Hãy tạo mạng lab trước.",
    );
  if (settings?.hostPort && activePortOwner(state, settings.hostPort))
    return portInUse(state, settings.hostPort);
  const id = `c${String(state.creations + 1).padStart(2, "0")}`;
  return succeeded(state, `${id}\n`, [
    ...pullEvents(state),
    // Docker creates a named volume that does not exist yet.
    ...(settings?.mountsNotes && !state.notesVolume
      ? [{ type: "docker.volume.created", payload: { volume: "notes" } }]
      : []),
    {
      type: "docker.container.created",
      payload: { id, name, image, ...settings },
    },
    { type: "docker.container.started", payload: { id, name } },
  ]);
}

function portInUse(state: DockerState, port: number) {
  return failed(
    state,
    "port_in_use",
    `Error response from daemon: Bind for 127.0.0.1:${port} failed: port is already allocated. Cổng loopback ${port} đã được container khác sử dụng.`,
  );
}

function changeContainer(
  state: DockerState,
  command: "start" | "stop" | "rm",
  args: readonly string[],
) {
  const [name] = args;
  if (args.length !== 1 || !name || !CONTAINER_NAME.test(name))
    return failed(
      state,
      "invalid_arguments",
      `Dùng docker ${command} với một tên container trong bài học.`,
    );
  const container = state.containers.find((entry) => entry.name === name);
  if (!container)
    return failed(
      state,
      "unknown_container",
      `Error response from daemon: No such container: ${name}. Chưa có container mang tên này.`,
    );
  const payload = { id: container.id, name };
  if (command === "rm") {
    if (container.status === "running")
      return failed(
        state,
        "container_running",
        `Error response from daemon: cannot remove container "${name}": container is running. Hãy dừng container trước khi xóa.`,
      );
    return succeeded(state, `${name}\n`, [
      { type: "docker.container.removed", payload },
    ]);
  }
  const start = command === "start";
  if (start === (container.status === "running"))
    return succeeded(state, `${name}\n`);
  const port = container.resources?.hostPort;
  if (start && port && activePortOwner(state, port))
    return portInUse(state, port);
  return succeeded(state, `${name}\n`, [
    {
      type: start ? "docker.container.started" : "docker.container.stopped",
      payload,
    },
  ]);
}

function listContainers(state: DockerState, args: readonly string[]) {
  if (args.length !== 0 && (args.length !== 1 || args[0] !== "-a"))
    return failed(
      state,
      "invalid_arguments",
      "Dùng docker ps hoặc docker ps -a.",
    );
  // The lesson programs run as PID 1 and ignore TERM, so stop ends in KILL.
  const statusLabels = {
    created: "Created",
    running: "Up",
    exited: "Exited (137)",
  };
  const listing = state.containers
    .filter((container) => args.length === 1 || container.status === "running")
    .reverse()
    .map(({ id, image, name, status, resources }) => [
      id,
      image,
      statusLabels[status],
      status === "running" && resources?.hostPort
        ? `127.0.0.1:${resources.hostPort}->80/tcp`
        : "",
      name,
    ]);
  return succeeded(
    state,
    `${columns([["CONTAINER ID", "IMAGE", "STATUS", "PORTS", "NAMES"], ...listing])}\n`,
  );
}

function imageCommand(state: DockerState, args: readonly string[]) {
  const [command, image] = args;
  if (command === "ls" && args.length === 1)
    return succeeded(
      state,
      `${columns([["REPOSITORY", "TAG"], ...state.images.map((reference) => reference.split(":"))])}\n`,
    );
  if (command !== "rm" || args.length !== 2)
    return failed(
      state,
      "invalid_arguments",
      "Dùng docker image ls hoặc docker image rm với image trong bài học.",
    );
  if (image !== DOCKER_LESSON_IMAGE)
    return failed(
      state,
      "unsupported_image",
      `Bài này chỉ hỗ trợ image ${DOCKER_LESSON_IMAGE}.`,
    );
  if (!state.images.includes(image))
    return failed(
      state,
      "missing_image",
      `Error response from daemon: No such image: ${image}. Image chưa có trong phiên này.`,
    );
  if (state.containers.some((entry) => entry.image === image))
    return failed(
      state,
      "image_in_use",
      `Error response from daemon: conflict: unable to delete ${image} (must be forced). Container vẫn tham chiếu image này. Hãy xóa container trước.`,
    );
  return succeeded(state, `Untagged: ${image}\n`, [
    { type: "docker.image.removed", payload: { image } },
  ]);
}

const docker: CommandHandler<DockerState> = ({
  args: [command, ...args],
  state,
}) => {
  switch (command) {
    case "pull":
      if (args.length !== 1 || args[0] !== DOCKER_LESSON_IMAGE)
        return failed(
          state,
          "unsupported_image",
          `Dùng docker pull ${DOCKER_LESSON_IMAGE}.`,
        );
      return succeeded(
        state,
        `Status: ${state.images.length ? "Image is up to date" : "Downloaded newer image"} for ${DOCKER_LESSON_IMAGE}\ndocker.io/library/${DOCKER_LESSON_IMAGE}\n`,
        pullEvents(state),
      );
    case "run":
      return runContainer(state, args);
    case "start":
    case "stop":
    case "rm":
      return changeContainer(state, command, args);
    case "ps":
      return listContainers(state, args);
    case "image":
      return imageCommand(state, args);
    default:
      return failed(
        state,
        "unsupported_command",
        "Thử docker pull, docker run, docker ps, docker stop, docker start, docker rm hoặc docker image.",
      );
  }
};

const dockerWithResources: CommandHandler<DockerState> = (input) => {
  const {
    state,
    args: [command, ...args],
  } = input;
  if (command === "network") return networkCommand(state, args);
  if (command === "volume") return volumeCommand(state, args);
  if (command === "run") {
    const launch = parseResourceRun(args);
    return launch
      ? launchContainer(state, launch.name, launch.image, launch.settings)
      : failed(
          state,
          "invalid_arguments",
          "Dùng dạng docker run trong hướng dẫn. Bài này chỉ hỗ trợ mạng lab, cổng loopback 8080/8081 và volume notes.",
        );
  }
  return docker(input);
};

const registries = {
  lifecycle: createCommandRegistry([{ name: "docker", handler: docker }]),
  resources: createCommandRegistry([
    { name: "docker", handler: dockerWithResources },
    { name: "probe", handler: probe },
    { name: "note", handler: note },
  ]),
};

export type DockerLesson = keyof typeof registries;

export function runDockerCommand(
  state: DockerState,
  commandLine: string,
  context: ExecutionContext,
  lesson: DockerLesson = "lifecycle",
) {
  return executeCommand({
    registry: registries[lesson],
    state,
    commandLine,
    context,
  });
}
