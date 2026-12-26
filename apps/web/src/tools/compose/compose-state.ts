import type { DomainEvent } from "@devvisual/simulation-core";
import {
  startOrder,
  type ComposeProject,
  type ComposeService,
} from "./compose-model";

export type ContainerStatus =
  | "created"
  | "running"
  | "healthy"
  | "unhealthy"
  /** One-shot container that finished with exit code 0. */
  | "completed"
  /** The application gave up and exited with code 1. */
  | "crashed"
  | "stopped";

export type ComposeState = Readonly<{
  project: ComposeProject;
  /** Containers that exist. A missing key means "not created yet". */
  containers: Readonly<Partial<Record<string, ContainerStatus>>>;
  networks: readonly string[];
  volumes: readonly string[];
  /** Services whose healthcheck the learner made fail. */
  failing: readonly string[];
  /** Services whose application exits when a dependency does not answer yet. */
  impatient: readonly string[];
}>;

export function createComposeState(project: ComposeProject): ComposeState {
  return Object.freeze({
    project,
    containers: Object.freeze({}),
    networks: project.networks.flatMap(({ name, external }) =>
      external ? [name] : [],
    ),
    volumes: project.volumes.flatMap(({ name, external }) =>
      external ? [name] : [],
    ),
    failing: [],
    impatient: [],
  });
}

export function findService(state: ComposeState, name: string) {
  return state.project.services.find((service) => service.name === name);
}

/** The main process runs, whatever the healthcheck says. */
export function isUp(state: ComposeState, name: string) {
  const status = state.containers[name];
  return status === "running" || status === "healthy" || status === "unhealthy";
}

export function sharedNetworks(a: ComposeService, b: ComposeService) {
  return a.networks.filter((network) => b.networks.includes(network));
}

/** Someone waits for this service to finish, so it is a one-shot job. */
export function isJob(project: ComposeProject, name: string) {
  return project.services.some(({ dependsOn }) =>
    dependsOn.some(
      (dependency) =>
        dependency.service === name &&
        dependency.condition === "service_completed_successfully",
    ),
  );
}

export type Impact = Readonly<{ service: string; cause: string; via: string }>;

/**
 * Running services that lost something they depend on. `cause` is the broken
 * service and `via` the direct dependency that leads to it.
 */
export function impacts(state: ComposeState): readonly Impact[] {
  const { project } = state;
  const found = new Map<string, Impact>();
  for (const name of startOrder(project.services)) {
    const service = findService(state, name)!;
    if (!isUp(state, name)) continue;
    for (const dependency of service.dependsOn) {
      const target = findService(state, dependency.service);
      if (!target || dependency.condition === "service_completed_successfully")
        continue;
      const working =
        isUp(state, target.name) &&
        state.containers[target.name] !== "unhealthy" &&
        sharedNetworks(service, target).length > 0;
      const upstream = found.get(target.name);
      if (working && !upstream) continue;
      found.set(name, {
        service: name,
        cause: working ? upstream!.cause : target.name,
        via: target.name,
      });
      break;
    }
  }
  return project.services.flatMap(({ name }) => found.get(name) ?? []);
}

export function applyComposeEvent(
  state: ComposeState,
  { type, payload }: DomainEvent,
): ComposeState {
  const { service, network, volume, from, to } = payload;
  const status = (next: ContainerStatus) =>
    typeof service === "string"
      ? freeze({
          ...state,
          containers: { ...state.containers, [service]: next },
        })
      : state;
  const edit = (change: (current: ComposeService) => ComposeService) =>
    freeze({
      ...state,
      project: {
        ...state.project,
        services: state.project.services.map((current) =>
          current.name === service ? change(current) : current,
        ),
      },
    });
  switch (type) {
    case "compose.network.created":
      return typeof network === "string"
        ? freeze({ ...state, networks: [...state.networks, network] })
        : state;
    case "compose.network.removed":
      return freeze({
        ...state,
        networks: state.networks.filter((name) => name !== network),
      });
    case "compose.volume.created":
      return typeof volume === "string"
        ? freeze({ ...state, volumes: [...state.volumes, volume] })
        : state;
    case "compose.volume.removed":
      return freeze({
        ...state,
        volumes: state.volumes.filter((name) => name !== volume),
      });
    case "compose.service.created":
      return status("created");
    case "compose.service.started":
      return status("running");
    case "compose.service.healthy":
      return status("healthy");
    case "compose.service.unhealthy":
      return status("unhealthy");
    case "compose.service.completed":
      return status("completed");
    case "compose.service.crashed":
      return status("crashed");
    case "compose.service.stopped":
      return status("stopped");
    case "compose.service.removed": {
      const containers = { ...state.containers };
      if (typeof service === "string") delete containers[service];
      return freeze({ ...state, containers });
    }
    case "compose.healthcheck.broken":
      return typeof service === "string"
        ? freeze({ ...state, failing: [...state.failing, service] })
        : state;
    case "compose.healthcheck.fixed":
      return freeze({
        ...state,
        failing: state.failing.filter((name) => name !== service),
      });
    case "compose.retry.changed":
      return freeze({
        ...state,
        impatient: [
          ...state.impatient.filter((name) => name !== service),
          ...(typeof service === "string" && !payload.on ? [service] : []),
        ],
      });
    case "compose.condition.changed":
      return edit((current) => ({
        ...current,
        dependsOn: current.dependsOn.map((item) =>
          item.service === payload.dependency
            ? {
                ...item,
                condition: payload.condition as typeof item.condition,
              }
            : item,
        ),
      }));
    case "compose.port.changed":
      return edit((current) => ({
        ...current,
        ports: current.ports.map((port) =>
          port.host === from && typeof to === "number"
            ? { ...port, host: to }
            : port,
        ),
      }));
    case "compose.network.detached":
      return edit((current) => ({
        ...current,
        networks: current.networks.filter((name) => name !== network),
      }));
    case "compose.network.attached": {
      if (typeof network !== "string") return state;
      const next = edit((current) => ({
        ...current,
        networks: [...current.networks, network],
      }));
      // `default` exists without being declared in the file.
      if (next.project.networks.some(({ name }) => name === network))
        return next;
      return freeze({
        ...next,
        project: {
          ...next.project,
          networks: [
            ...next.project.networks,
            { name: network, external: false },
          ],
        },
      });
    }
    default:
      // compose.service.blocked reports a refusal and changes nothing.
      return state;
  }
}

function freeze(state: ComposeState): ComposeState {
  return Object.freeze(state);
}
