import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
  type HandlerOutcome,
} from "@devvisual/simulation-core";

export const DOCKER_LESSON_IMAGE = "busybox:1.37.0";
const CONTAINER_LIMIT = 4;
const CREATION_LIMIT = 99;
const CONTAINER_NAME = /^[a-z][a-z0-9-]{0,23}$/u;
type ContainerStatus = "created" | "running" | "exited";
type LessonContainer = Readonly<{
  id: string;
  name: string;
  image: typeof DOCKER_LESSON_IMAGE;
  status: ContainerStatus;
}>;
export type DockerState = Readonly<{
  images: readonly (typeof DOCKER_LESSON_IMAGE)[];
  containers: readonly LessonContainer[];
  creations: number;
}>;

export const initialDockerState: DockerState = Object.freeze({
  images: Object.freeze([]),
  containers: Object.freeze([]),
  creations: 0,
});

export function applyDockerEvent(
  state: DockerState,
  { type, payload }: DomainEvent,
): DockerState {
  const { id, name, image } = payload;
  if (type === "docker.image.pulled" && image === DOCKER_LESSON_IMAGE)
    return Object.freeze({ ...state, images: Object.freeze([image] as const) });
  if (type === "docker.image.removed" && image === DOCKER_LESSON_IMAGE)
    return Object.freeze({ ...state, images: initialDockerState.images });
  if (typeof id !== "string") return state;
  if (
    type === "docker.container.created" &&
    typeof name === "string" &&
    image === DOCKER_LESSON_IMAGE
  ) {
    const container: LessonContainer = Object.freeze({
      id,
      name,
      image,
      status: "created",
    });
    return Object.freeze({
      ...state,
      containers: Object.freeze([...state.containers, container]),
      creations: state.creations + 1,
    });
  }
  if (type === "docker.container.removed")
    return Object.freeze({
      ...state,
      containers: Object.freeze(
        state.containers.filter((container) => container.id !== id),
      ),
    });
  const status =
    type === "docker.container.started"
      ? "running"
      : type === "docker.container.stopped"
        ? "exited"
        : null;
  if (!status) return state;
  return Object.freeze({
    ...state,
    containers: Object.freeze(
      state.containers.map((container) =>
        container.id === id
          ? Object.freeze({ ...container, status })
          : container,
      ),
    ),
  });
}

function succeeded(
  state: DockerState,
  stdout: string,
  events: readonly DomainEvent[] = [],
): HandlerOutcome<DockerState> {
  return {
    status: "succeeded",
    nextState: events.reduce(applyDockerEvent, state),
    events,
    output: { stdout, stderr: "" },
  };
}

function failed(
  state: DockerState,
  code: string,
  message: string,
): HandlerOutcome<DockerState> {
  return {
    status: "failed",
    code: `docker.${code}`,
    message,
    nextState: state,
    events: [],
    output: { stdout: "", stderr: "" },
  };
}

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
  if (image !== DOCKER_LESSON_IMAGE)
    return failed(
      state,
      "unsupported_image",
      `Bài này chỉ hỗ trợ image ${DOCKER_LESSON_IMAGE}.`,
    );
  if (state.containers.some((container) => container.name === name))
    return failed(state, "name_in_use", "Một container đã dùng tên này.");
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
  const id = `c${String(state.creations + 1).padStart(2, "0")}`;
  return succeeded(state, `${id}\n`, [
    ...pullEvents(state),
    { type: "docker.container.created", payload: { id, name, image } },
    { type: "docker.container.started", payload: { id, name } },
  ]);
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
      "Chưa có container mang tên này.",
    );
  const payload = { id: container.id, name };
  if (command === "rm") {
    if (container.status === "running")
      return failed(
        state,
        "container_running",
        "Hãy dừng container trước khi xóa.",
      );
    return succeeded(state, `${name}\n`, [
      { type: "docker.container.removed", payload },
    ]);
  }
  const start = command === "start";
  if (start === (container.status === "running"))
    return succeeded(state, `${name}\n`);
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
  const statusLabels = { created: "Created", running: "Up", exited: "Exited" };
  const listing = state.containers
    .filter((container) => args.length === 1 || container.status === "running")
    .reverse()
    .map(
      ({ id, image, name, status }) =>
        `${id} ${image} ${name} ${statusLabels[status]}\n`,
    );
  return succeeded(state, "ID IMAGE NAME STATUS\n" + listing.join(""));
}

function imageCommand(state: DockerState, args: readonly string[]) {
  const [command, image] = args;
  if (command === "ls" && args.length === 1)
    return succeeded(
      state,
      "REPOSITORY TAG\n" +
        state.images
          .map((reference) => reference.replace(":", " ") + "\n")
          .join(""),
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
    return failed(state, "missing_image", "Image chưa có trong phiên này.");
  if (state.containers.some((entry) => entry.image === image))
    return failed(
      state,
      "image_in_use",
      "Container vẫn tham chiếu image này. Hãy xóa container trước.",
    );
  return succeeded(state, `${image}\n`, [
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
      return succeeded(state, `${DOCKER_LESSON_IMAGE}\n`, pullEvents(state));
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

const registry = createCommandRegistry([{ name: "docker", handler: docker }]);

export function runDockerCommand(
  state: DockerState,
  commandLine: string,
  context: ExecutionContext,
) {
  return executeCommand({ registry, state, commandLine, context });
}
