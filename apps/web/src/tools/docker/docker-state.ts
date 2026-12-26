import type { DomainEvent, HandlerOutcome } from "@devvisual/simulation-core";

export const DOCKER_LESSON_IMAGE = "busybox:1.37.0";
export const CONTAINER_NAME = /^[a-z][a-z0-9-]{0,23}$/u;
type DockerNetwork = "bridge" | "lab";
export type HostPort = 8080 | 8081;
export type DockerRunSettings = Readonly<{
  network: DockerNetwork;
  hostPort: HostPort | null;
  mountsNotes: boolean;
}>;
type ContainerStatus = "created" | "running" | "exited";
type LessonContainer = Readonly<{
  id: string;
  name: string;
  image: typeof DOCKER_LESSON_IMAGE;
  status: ContainerStatus;
  /** Note kept in the writable layer of the container itself. */
  ownNote?: string;
  resources?: Readonly<{
    networks: readonly DockerNetwork[];
    hostPort: HostPort | null;
    mountsNotes: boolean;
  }>;
}>;
export type DockerState = Readonly<{
  images: readonly (typeof DOCKER_LESSON_IMAGE)[];
  containers: readonly LessonContainer[];
  creations: number;
  labNetwork: boolean;
  notesVolume: Readonly<{ text: string | null }> | null;
}>;

export const initialDockerState: DockerState = Object.freeze({
  images: Object.freeze([]),
  containers: Object.freeze([]),
  creations: 0,
  labNetwork: false,
  notesVolume: null,
});

export function applyDockerEvent(
  state: DockerState,
  { type, payload }: DomainEvent,
): DockerState {
  const { id, name, image, network, hostPort, mountsNotes, text } = payload;
  if (type === "docker.image.pulled" && image === DOCKER_LESSON_IMAGE)
    return Object.freeze({ ...state, images: Object.freeze([image] as const) });
  if (type === "docker.image.removed" && image === DOCKER_LESSON_IMAGE)
    return Object.freeze({ ...state, images: initialDockerState.images });
  if (type === "docker.network.created")
    return Object.freeze({ ...state, labNetwork: true });
  if (type === "docker.volume.created")
    return Object.freeze({
      ...state,
      notesVolume: Object.freeze({ text: null }),
    });
  if (type === "docker.volume.removed")
    return Object.freeze({ ...state, notesVolume: null });
  if (type === "docker.volume.written" && typeof text === "string")
    return Object.freeze({ ...state, notesVolume: Object.freeze({ text }) });
  if (typeof id !== "string") return state;
  if (type === "docker.container.written" && typeof text === "string")
    return Object.freeze({
      ...state,
      containers: Object.freeze(
        state.containers.map((entry) =>
          entry.id === id ? Object.freeze({ ...entry, ownNote: text }) : entry,
        ),
      ),
    });
  if (
    type === "docker.container.created" &&
    typeof name === "string" &&
    image === DOCKER_LESSON_IMAGE
  ) {
    const resources =
      network === "bridge" || network === "lab"
        ? Object.freeze({
            networks: Object.freeze([network] as const),
            hostPort: hostPort === 8080 || hostPort === 8081 ? hostPort : null,
            mountsNotes: mountsNotes === true,
          })
        : undefined;
    const container: LessonContainer = Object.freeze({
      id,
      name,
      image,
      status: "created",
      ...(resources ? { resources } : {}),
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
  if (type === "docker.network.connected" && network === "lab")
    return Object.freeze({
      ...state,
      containers: Object.freeze(
        state.containers.map((entry) => {
          if (entry.id !== id || !entry.resources) return entry;
          return Object.freeze({
            ...entry,
            resources: Object.freeze({
              ...entry.resources,
              networks: Object.freeze([
                ...entry.resources.networks,
                network,
              ] as const),
            }),
          });
        }),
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

export function activePortOwner(state: DockerState, port: HostPort) {
  return state.containers.find(
    (entry) => entry.status === "running" && entry.resources?.hostPort === port,
  );
}

export function succeeded(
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

export function failed(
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
