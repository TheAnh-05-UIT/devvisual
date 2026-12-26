import { describe, expect, it } from "vitest";
import {
  applyDockerEvent,
  initialDockerState,
  runDockerCommand,
} from "./docker-lifecycle";

function launch(name: string, options = "") {
  return `docker run -d --name ${name} ${options} busybox:1.37.0 httpd -f -p 80`;
}
const mount = "--mount type=volume,src=notes,dst=/data";
const publish = "-p 127.0.0.1:8080:80";
const context = {
  executionId: "docker-resource-test",
  occurredAt: "2026-01-01T00:00:00.000Z",
};

function run(
  commandLine: string,
  state = initialDockerState,
  executionId = context.executionId,
) {
  return runDockerCommand(
    state,
    commandLine,
    { ...context, executionId },
    "resources",
  );
}

function play(lines: string[]) {
  let state = initialDockerState;
  const results = lines.map((line, index) => {
    const result = run(line, state, `docker-${index}`);
    state = result.nextState;
    return result;
  });
  return { state, results };
}

describe("Docker resource lesson", () => {
  it("resolves names only across a shared user-defined bridge", () => {
    const defaultBridge = play([launch("web"), launch("client")]).state;
    expect(run("probe container client web", defaultBridge)).toMatchObject({
      status: "failed",
      error: { code: "docker.name_unreachable" },
    });
    const { state } = play([
      "docker network create lab",
      launch("web", "--network lab"),
      launch("client"),
    ]);
    expect(run("docker network ls", state).stdout).toBe(
      "NAME    DRIVER  SCOPE\nbridge  bridge  local\nlab     bridge  local\n",
    );
    expect(run("probe container client web", state)).toMatchObject({
      status: "failed",
      error: { code: "docker.name_unreachable" },
    });
    const connected = run("docker network connect lab client", state);
    expect(connected.events.map(({ type }) => type)).toEqual([
      "docker.network.connected",
    ]);
    expect(
      connected.nextState.containers.find(({ name }) => name === "client")
        ?.resources?.networks,
    ).toEqual(["bridge", "lab"]);
    expect(run("probe container client web", connected.nextState).stdout).toBe(
      "TCP 80 · web\n",
    );
    const stopped = run("docker stop web", connected.nextState).nextState;
    expect(run("probe container client web", stopped).status).toBe("failed");
    const restarted = run("docker start web", stopped).nextState;
    expect(run("probe container client web", restarted).stdout).toBe(
      "TCP 80 · web\n",
    );
  });

  it("reserves loopback bindings only for running containers and rechecks restart", () => {
    const web = run(launch("web", publish)).nextState;
    expect(run("probe host 8080", web).stdout).toBe(
      "127.0.0.1:8080 → web:80\n",
    );
    expect(run("probe host 8081", web)).toMatchObject({
      status: "failed",
      error: { code: "docker.port_unbound" },
    });
    const rejected = run(launch("other", publish), web);
    expect(rejected).toMatchObject({
      status: "failed",
      error: { code: "docker.port_in_use" },
      events: [],
    });
    expect(rejected.nextState).toBe(web);

    const stopped = run("docker stop web", web).nextState;
    expect(run("probe host 8080", stopped).status).toBe("failed");
    const other = run(launch("other", publish), stopped).nextState;
    expect(run("docker start web", other)).toMatchObject({
      status: "failed",
      error: { code: "docker.port_in_use" },
      events: [],
    });
    expect(run("probe host 8080", other).stdout).toBe(
      "127.0.0.1:8080 → other:80\n",
    );
  });

  it("shares one named note and preserves it across container replacement", () => {
    const { state, results } = play([
      "docker volume create notes",
      launch("writer", mount),
      'note write writer "Chào Docker"',
      launch("reader", mount),
      "note read reader",
      "docker stop writer",
      "docker rm writer",
      "docker stop reader",
      "docker rm reader",
      launch("new-reader", mount),
      "note read new-reader",
    ]);
    expect(results[4]?.stdout).toBe("Chào Docker\n");
    expect(results.at(-1)?.stdout).toBe("Chào Docker\n");
    expect(state.notesVolume?.text).toBe("Chào Docker");
    expect(results[1]?.nextState.notesVolume?.text).toBeNull();
    expect(run("docker volume ls", state).stdout).toBe(
      "DRIVER  VOLUME NAME\nlocal   notes\n",
    );
    const stopped = run("docker stop new-reader", state).nextState;
    const used = run("docker volume rm notes", stopped);
    expect(used).toMatchObject({
      status: "failed",
      error: { code: "docker.volume_in_use" },
      events: [],
    });
    expect(used.nextState).toBe(stopped);
    const unmounted = run("docker rm new-reader", stopped).nextState;
    expect(
      run("docker volume rm notes", unmounted).nextState.notesVolume,
    ).toBeNull();
  });

  it("bounds virtual text and limits access to running mounted containers", () => {
    const { state } = play([
      "docker volume create notes",
      launch("writer", mount),
      launch("other"),
    ]);
    expect(run("note read other", state)).toMatchObject({
      status: "failed",
      error: { code: "docker.volume_unmounted" },
    });
    const text = "🦊".repeat(120);
    const saved = run(`note write writer ${text}`, state);
    expect(saved.nextState.notesVolume?.text).toBe(text);
    const rejected = run(`note write writer ${text}x`, saved.nextState);
    expect(rejected).toMatchObject({
      status: "failed",
      error: { code: "docker.text_limit" },
      events: [],
    });
    expect(rejected.nextState).toBe(saved.nextState);
    const stopped = run("docker stop writer", saved.nextState).nextState;
    expect(run("note read writer", stopped)).toMatchObject({
      status: "failed",
      error: { code: "docker.container_stopped" },
    });
  });

  it("replays resources, volume data, and mappings deterministically", () => {
    const lines = [
      "docker network create lab",
      "docker volume create notes",
      launch("web", `${publish} ${mount}`),
      "docker network connect lab web",
      "note write web Persist",
      "docker stop web",
    ];
    const outcome = play(lines);
    expect(play(lines)).toEqual(outcome);
    expect(
      outcome.results
        .flatMap(({ events }) => events)
        .reduce(applyDockerEvent, initialDockerState),
    ).toEqual(outcome.state);
    expect(outcome.state.containers[0]?.resources).toEqual({
      networks: ["bridge", "lab"],
      hostPort: 8080,
      mountsNotes: true,
    });
    expect(outcome.state.notesVolume?.text).toBe("Persist");
  });

  it("creates a named volume that a container asks for", () => {
    const result = run(launch("web", mount));
    expect(result.events.map(({ type }) => type)).toEqual([
      "docker.image.pulled",
      "docker.volume.created",
      "docker.container.created",
      "docker.container.started",
    ]);
  });

  it.each([
    [launch("web", "--network lab"), "docker.missing_network"],
    [launch("web", "-p 8080:80"), "docker.invalid_arguments"],
    [launch("web", "-p 127.0.0.1:9999:80"), "docker.invalid_arguments"],
    [launch("web", `${publish} ${publish}`), "docker.invalid_arguments"],
    [
      launch("web", "--mount type=bind,src=example,dst=/data"),
      "docker.invalid_arguments",
    ],
    ["probe host example.test", "docker.invalid_arguments"],
    ["docker network create external", "docker.invalid_arguments"],
  ])("rejects %s with no partial mutation", (line, code) => {
    const result = run(line);
    expect(result).toMatchObject({
      status: "failed",
      error: { code },
      events: [],
    });
    expect(result.nextState).toBe(initialDockerState);
  });

  it("keeps the resource commands outside the G009 lifecycle scope", () => {
    const result = runDockerCommand(
      initialDockerState,
      "docker network create lab",
      context,
    );
    expect(result).toMatchObject({
      status: "failed",
      error: { code: "docker.unsupported_command" },
      events: [],
    });
    expect(result.nextState).toBe(initialDockerState);
  });
});

it("keeps a note in the container only as long as the container lives", () => {
  const written = run('note write app "Mua sữa"', run(launch("app")).nextState);
  expect(written.nextState.notesVolume).toBeNull();
  const again = run(
    "docker start app",
    run("docker stop app", written.nextState).nextState,
  ).nextState;
  expect(run("note read app", again).stdout).toBe("Mua sữa\n");
  const removed = run(
    "docker rm app",
    run("docker stop app", again).nextState,
  ).nextState;
  expect(
    run("note read app", run(launch("app"), removed).nextState),
  ).toMatchObject({
    status: "failed",
    error: { code: "docker.volume_unmounted" },
  });
});
