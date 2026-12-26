import { describe, expect, it } from "vitest";
import {
  applyDockerEvent,
  initialDockerState,
  runDockerCommand,
} from "./docker-lifecycle";

const image = "busybox:1.37.0";
const runLine = (name = "demo") =>
  `docker run -d --name ${name} ${image} sleep 600`;
function run(commandLine: string, state = initialDockerState, turn = 1) {
  return runDockerCommand(state, commandLine, {
    executionId: `docker-test-${turn}`,
    occurredAt: "2026-01-01T00:00:00.000Z",
  });
}

describe("Docker lesson lifecycle", () => {
  it("acquires and lists the pinned image without creating a container", () => {
    expect(run("docker image ls").stdout).toBe("REPOSITORY  TAG\n");
    const pulled = run(`docker pull ${image}`);
    expect(pulled.events.map(({ type }) => type)).toEqual([
      "docker.image.pulled",
    ]);
    expect(pulled.nextState.images).toEqual([image]);
    expect(pulled.nextState.containers).toEqual([]);
    expect(run("docker image ls", pulled.nextState).stdout).toBe(
      "REPOSITORY  TAG\nbusybox     1.37.0\n",
    );
    const repeated = run(`docker pull ${image}`, pulled.nextState);
    expect(repeated.events).toEqual([]);
    expect(repeated.nextState).toBe(pulled.nextState);
  });

  it("pulls if missing and exposes the created snapshot before starting", () => {
    const started = run(runLine());
    expect(started.stdout).toBe("c01\n");
    expect(started.events.map(({ type }) => type)).toEqual([
      "docker.image.pulled",
      "docker.container.created",
      "docker.container.started",
    ]);
    const created = started.events
      .slice(0, 2)
      .reduce(applyDockerEvent, initialDockerState);
    expect(created.containers).toEqual([
      { id: "c01", name: "demo", image, status: "created" },
    ]);
    expect(started.nextState.containers[0]?.status).toBe("running");
    expect(
      run(runLine("second"), started.nextState).events.map(({ type }) => type),
    ).toEqual(["docker.container.created", "docker.container.started"]);
    expect(initialDockerState.images).toEqual([]);
  });

  it("hides stopped containers unless asked and starts the same container again", () => {
    const started = run(runLine()).nextState;
    expect(run("docker ps", started).stdout).toContain("demo");
    const stopped = run("docker stop demo", started);
    expect(stopped.events.map(({ type }) => type)).toEqual([
      "docker.container.stopped",
    ]);
    expect(run("docker ps", stopped.nextState).stdout).not.toContain("demo");
    expect(run("docker ps -a", stopped.nextState).stdout).toMatch(
      /Exited \(137\)\s+demo/u,
    );
    const restarted = run("docker start demo", stopped.nextState);
    expect(restarted.events.map(({ type }) => type)).toEqual([
      "docker.container.started",
    ]);
    expect(restarted.nextState.containers).toEqual(started.containers);
    expect(stopped.nextState.containers[0]?.status).toBe("exited");
    expect(run("docker start demo", restarted.nextState).nextState).toBe(
      restarted.nextState,
    );
    expect(run("docker stop demo", stopped.nextState).nextState).toBe(
      stopped.nextState,
    );
  });

  it("guards running containers and referenced images and removes them separately", () => {
    const started = run(runLine()).nextState;
    expect(run("docker rm demo", started)).toMatchObject({
      status: "failed",
      error: { code: "docker.container_running" },
      events: [],
    });
    expect(run(`docker image rm ${image}`, started).nextState).toBe(started);
    const stopped = run("docker stop demo", started).nextState;
    const referenced = run(`docker image rm ${image}`, stopped);
    expect(referenced).toMatchObject({
      status: "failed",
      error: { code: "docker.image_in_use" },
      events: [],
    });
    expect(referenced.nextState).toBe(stopped);
    const removed = run("docker rm demo", stopped);
    expect(removed.events.map(({ type }) => type)).toEqual([
      "docker.container.removed",
    ]);
    expect(removed.nextState.images).toEqual([image]);
    const untagged = run(`docker image rm ${image}`, removed.nextState);
    expect(untagged.events.map(({ type }) => type)).toEqual([
      "docker.image.removed",
    ]);
    expect(untagged.nextState.images).toEqual([]);
    expect(run(runLine(), untagged.nextState).stdout).toBe("c02\n");
  });

  it("reconstructs the bounded state from ordered events", () => {
    function play() {
      let state = initialDockerState;
      return [
        runLine(),
        "docker stop demo",
        "docker start demo",
        "docker stop demo",
        "docker rm demo",
        `docker image rm ${image}`,
      ].map((line, index) => {
        const outcome = run(line, state, index + 1);
        state = outcome.nextState;
        return outcome;
      });
    }
    const outcomes = play();
    expect(play()).toEqual(outcomes);
    expect(
      outcomes
        .flatMap(({ events }) => events)
        .reduce(applyDockerEvent, initialDockerState),
    ).toEqual(outcomes.at(-1)?.nextState);
  });

  it("rejects duplicate names and a fifth container", () => {
    let state = initialDockerState;
    for (const name of ["one", "two", "three", "four"])
      state = run(runLine(name), state).nextState;
    expect(state.containers).toHaveLength(4);
    expect(run(runLine("one"), state)).toMatchObject({
      status: "failed",
      error: { code: "docker.name_in_use" },
      events: [],
    });
    const fifth = run(runLine("five"), state);
    expect(fifth).toMatchObject({
      status: "failed",
      error: { code: "docker.capacity" },
      events: [],
    });
    expect(fifth.nextState).toBe(state);
  });

  it("caps lifetime creations even if all containers were removed", () => {
    let state = initialDockerState;
    for (let number = 1; number <= 99; number += 1) {
      const started = run(runLine(), state);
      expect(started.status).toBe("succeeded");
      state = run(
        "docker rm demo",
        run("docker stop demo", started.nextState).nextState,
      ).nextState;
    }
    const limited = run(runLine(), state);
    expect(limited).toMatchObject({
      status: "failed",
      error: { code: "docker.creation_limit" },
      events: [],
    });
    expect(limited.nextState).toBe(state);
    expect(state.containers).toEqual([]);
  });

  it.each([
    ["docker pull private.example/image:latest", "docker.unsupported_image"],
    [runLine("a".repeat(25)), "docker.invalid_arguments"],
    [runLine("__proto__"), "docker.invalid_arguments"],
    ["docker stop missing", "docker.unknown_container"],
    ["docker ps --all", "docker.invalid_arguments"],
    [`docker run -d --name demo ${image} sh`, "docker.invalid_arguments"],
    ["docker exec demo sleep 600", "docker.unsupported_command"],
  ])("rejects %s without changing the fixture", (line, code) => {
    const rejected = run(line);
    expect(rejected).toMatchObject({
      status: "failed",
      error: { code },
      events: [],
    });
    expect(rejected.nextState).toBe(initialDockerState);
  });
});
