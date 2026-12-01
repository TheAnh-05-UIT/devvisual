import {
  parseCommand,
  type CommandExecutionResult,
} from "@devvisual/simulation-core";
import type { DockerGuide, DockerGuideStep } from "../learning/docker-guides";
import { PRACTICE_NOTE } from "../learning/docker-practice-lessons";
import {
  DOCKER_LESSON_IMAGE,
  type DockerState,
} from "./docker-lifecycle/docker-state";

function completesStep(
  check: DockerGuideStep["check"],
  parsed: ReturnType<typeof parseCommand>,
  result: CommandExecutionResult<DockerState>,
) {
  const state = result.nextState;
  const commandIs = (name: string, ...args: string[]) =>
    parsed.ok &&
    parsed.command.name === name &&
    parsed.command.args.length === args.length &&
    args.every((arg, index) => arg === parsed.command.args[index]);
  const container = (name: string) =>
    state.containers.find((entry) => entry.name === name);
  const event = (type: string, name?: string) =>
    result.events.find(
      (entry) =>
        entry.type === type &&
        (name === undefined || entry.payload.name === name),
    );

  const web = container("web");
  const client = container("client");
  const publishedWeb =
    web?.status === "running" &&
    web.resources?.hostPort === 8080 &&
    web.resources.networks.includes("lab");
  if (check === "names-unreachable") {
    return (
      result.status === "failed" &&
      result.error.code === "docker.name_unreachable" &&
      commandIs("probe", "container", "client", "web") &&
      publishedWeb &&
      client?.status === "running" &&
      client.resources?.networks.includes("bridge") &&
      !client.resources?.networks.includes("lab")
    );
  }
  if (result.status === "failed") return false;

  const demo = container("demo");
  const hasImage = state.images.includes(DOCKER_LESSON_IMAGE);
  const knownNote = state.notesVolume?.text === PRACTICE_NOTE;
  const writer = container("writer");
  const reader = container("reader");
  const sharedReader =
    reader?.status === "running" &&
    reader.resources?.mountsNotes === true &&
    !writer &&
    knownNote;
  const connected =
    client?.status === "running" && client.resources?.networks.includes("lab");

  switch (check) {
    case "image-available":
      return hasImage;
    case "image-before-container":
      return (
        commandIs("docker", "pull", DOCKER_LESSON_IMAGE) &&
        hasImage &&
        state.containers.length === 0
      );
    case "images-before-container":
      return (
        commandIs("docker", "image", "ls") &&
        hasImage &&
        state.containers.length === 0
      );
    case "container-started":
      return result.events.some(
        ({ type, payload }) =>
          type === "docker.container.started" &&
          state.containers.some(
            ({ id, status }) => id === payload.id && status === "running",
          ),
      );
    case "images-listed":
      return commandIs("docker", "image", "ls") && hasImage;
    case "demo-started": {
      const created = event("docker.container.created", "demo");
      const started = event("docker.container.started", "demo");
      return (
        demo?.status === "running" &&
        created !== undefined &&
        started !== undefined &&
        created.sequence < started.sequence
      );
    }
    case "demo-stopped":
      return (
        Boolean(event("docker.container.stopped", "demo")) &&
        demo?.status === "exited"
      );
    case "running-listed":
      return commandIs("docker", "ps") && demo?.status === "exited";
    case "all-listed":
      return commandIs("docker", "ps", "-a") && demo?.status === "exited";
    case "demo-restarted":
      return (
        commandIs("docker", "start", "demo") &&
        event("docker.container.started", "demo")?.payload.id === demo?.id &&
        demo?.status === "running"
      );
    case "demo-removed":
      return (
        Boolean(event("docker.container.removed", "demo")) && !demo && hasImage
      );
    case "network-created":
      return state.labNetwork && Boolean(event("docker.network.created"));
    case "web-published":
      return publishedWeb && Boolean(event("docker.container.started", "web"));
    case "client-started":
      return (
        publishedWeb &&
        client?.status === "running" &&
        client.resources?.networks.includes("bridge") &&
        !client.resources?.networks.includes("lab") &&
        Boolean(event("docker.container.started", "client"))
      );
    case "client-connected":
      return (
        publishedWeb &&
        connected &&
        Boolean(event("docker.network.connected", "client"))
      );
    case "names-reachable":
      return (
        commandIs("probe", "container", "client", "web") &&
        publishedWeb &&
        connected
      );
    case "host-reachable":
      return commandIs("probe", "host", "8080") && publishedWeb && connected;
    case "volume-created":
      return (
        state.notesVolume !== null && Boolean(event("docker.volume.created"))
      );
    case "writer-mounted":
      return (
        writer?.status === "running" &&
        writer.resources?.mountsNotes &&
        Boolean(event("docker.container.started", "writer"))
      );
    case "note-written":
      return knownNote && Boolean(event("docker.volume.written", "writer"));
    case "writer-stopped":
      return (
        knownNote &&
        writer?.status === "exited" &&
        Boolean(event("docker.container.stopped", "writer"))
      );
    case "writer-removed":
      return (
        !writer &&
        knownNote &&
        Boolean(event("docker.container.removed", "writer"))
      );
    case "reader-mounted":
      return (
        sharedReader && Boolean(event("docker.container.started", "reader"))
      );
    case "note-read":
      return commandIs("note", "read", "reader") && sharedReader;
  }
}

export function advanceDockerGuide(
  guide: DockerGuide,
  completed: number,
  command: string,
  result: CommandExecutionResult<DockerState>,
): number {
  if (completed === guide.steps.length) return completed;
  if (
    guide.slug === "container-lifecycle" &&
    completed > 2 &&
    guide.steps[completed]?.check !== "demo-removed" &&
    result.events.some(
      ({ type, payload }) =>
        type === "docker.container.removed" && payload.name === "demo",
    )
  )
    return 2;
  if (
    guide.slug === "volume-persistence" &&
    completed > 0 &&
    result.events.some(
      ({ type, payload }) =>
        type === "docker.volume.removed" ||
        (completed >= 3 &&
          type === "docker.volume.written" &&
          payload.text !== PRACTICE_NOTE),
    )
  )
    return 0;
  const parsed = parseCommand(command);
  for (const { check } of guide.steps.slice(completed)) {
    if (!completesStep(check, parsed, result)) break;
    completed += 1;
  }
  return completed;
}
