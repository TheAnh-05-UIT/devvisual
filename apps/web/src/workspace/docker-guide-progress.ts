import {
  parseCommand,
  type CommandExecutionResult,
} from "@devvisual/simulation-core";
import type { DockerGuide, DockerGuideStep } from "../learning/docker-guides";
import {
  DOCKER_LESSON_IMAGE,
  type DockerState,
} from "./docker-lifecycle/docker-state";

function completesStep(
  check: DockerGuideStep["check"],
  command: string,
  result: CommandExecutionResult<DockerState>,
) {
  const state = result.nextState;
  switch (check) {
    case "image-available":
      return state.images.includes(DOCKER_LESSON_IMAGE);
    case "container-started":
      return result.events.some(
        ({ type, payload }) =>
          type === "docker.container.started" &&
          state.containers.some(
            ({ id, status }) => id === payload.id && status === "running",
          ),
      );
    case "images-listed": {
      const parsed = parseCommand(command);
      return (
        parsed.ok &&
        parsed.command.name === "docker" &&
        parsed.command.args.length === 2 &&
        parsed.command.args[0] === "image" &&
        parsed.command.args[1] === "ls" &&
        state.images.includes(DOCKER_LESSON_IMAGE)
      );
    }
  }
}

export function advanceDockerGuide(
  guide: DockerGuide,
  completed: number,
  command: string,
  result: CommandExecutionResult<DockerState>,
): number {
  if (result.status === "failed") return completed;
  for (const { check } of guide.steps.slice(completed)) {
    if (!completesStep(check, command, result)) break;
    completed += 1;
  }
  return completed;
}
