import { describe, expect, it } from "vitest";
import {
  applySystemEvent,
  initialLinuxSystem,
  runSystemCommand,
} from "./linux-system";

const run = (line: string, state = initialLinuxSystem) =>
  runSystemCommand(state, line, {
    executionId: "test-1",
    occurredAt: "2026-01-02T03:04:05.000Z",
  });

describe("G006 Linux lesson commands", () => {
  it("selects the owner, group and other read classes", () => {
    expect(run("cat private.txt").stdout).toBe("Tệp của người học.\n");
    expect(run("cat ./shared.txt").stdout).toBe("Tệp dùng chung trong nhóm.\n");
    expect(run("cat /home/learner/public.txt").stdout).toBe("Tệp công khai.\n");
    const chmod = run("chmod 044 private.txt");
    expect(chmod.status).toBe("succeeded");
    expect(run("cat private.txt", chmod.nextState)).toMatchObject({
      status: "failed",
      error: { code: "linux.permission_denied" },
    });
    expect(run("cat private.txt").status).toBe("succeeded");
    expect(run("chmod 777 shared.txt")).toMatchObject({
      status: "failed",
      error: { code: "linux.permission_denied" },
    });
  });

  it.each(["group-denied.txt", "other-denied.txt"])(
    "denies reading %s when only a different class has the read bit",
    (name) => {
      expect(run(`cat ${name}`)).toMatchObject({
        status: "failed",
        error: { code: "linux.permission_denied" },
        nextState: initialLinuxSystem,
        events: [],
      });
    },
  );

  it("lists the fixture and models stop, continue, and default termination", () => {
    expect(run("ps -e").stdout).toBe(
      "PID S CMD\n1 S session-init\n101 R lesson-worker\n102 S lesson-timer\n",
    );
    const stopped = run("kill -STOP 101");
    expect(run("ps -e", stopped.nextState).stdout).toContain(
      "101 T lesson-worker",
    );
    const resumed = run("kill -CONT 101", stopped.nextState);
    expect(run("ps -e", resumed.nextState).stdout).toContain(
      "101 R lesson-worker",
    );
    expect(
      run("ps -e", run("kill 101", resumed.nextState).nextState).stdout,
    ).not.toContain("101");
  });

  it("records TERM as pending on a stopped target and replays resume before exit", () => {
    const stopped = run("kill -STOP 101");
    const pending = run("kill -TERM 101", stopped.nextState);
    expect(run("ps -e", pending.nextState).stdout).toContain(
      "101 T lesson-worker",
    );
    const finished = run("kill -CONT 101", pending.nextState);
    expect(finished.events.map((event) => event.type)).toEqual([
      "linux.process.continued",
      "linux.process.exited",
    ]);
    expect(finished.events.reduce(applySystemEvent, pending.nextState)).toEqual(
      finished.nextState,
    );
    expect(run("ps -e", finished.nextState).stdout).not.toContain("101");
  });

  it("ends a stopped process at once with KILL", () => {
    const stopped = run("kill -STOP 101").nextState;
    const pending = run("kill -TERM 101", stopped).nextState;
    const killed = run("kill -KILL 101", pending);
    expect(killed.events).toMatchObject([
      { type: "linux.process.exited", payload: { pid: 101, signal: "KILL" } },
    ]);
    expect(killed.nextState.processes.map(({ pid }) => pid)).toEqual([1, 102]);
    expect(run("kill -KILL 1").status).toBe("failed");
  });

  it.each([
    "kill -STOP 1",
    "kill 0",
    "kill -1",
    "kill -HUP 101",
    "kill 999",
    "chmod 1777 private.txt",
    "cat /etc/passwd",
    "ps aux",
  ])("rejects %s without effects", (command) => {
    const result = run(command);
    expect(result.status).toBe("failed");
    expect(result.nextState).toBe(initialLinuxSystem);
    expect(result.events).toEqual([]);
  });
});
