import { describe, expect, it } from "vitest";
import { initialFilesystem } from "./filesystem";
import { applyFilesystemEvent, runFilesystemCommand } from "./linux-commands";

const context = {
  executionId: "test-1",
  occurredAt: "2026-01-02T03:04:05.000Z",
};
const run = (line: string, state = initialFilesystem) =>
  runFilesystemCommand(state, line, context);

describe("Linux filesystem exercises", () => {
  it("resolves absolute, relative and repeated separators with a physical cwd", () => {
    expect(run("pwd").stdout).toBe("/home/learner\n");
    const change = run("cd //home/learner/projects/.././");
    expect(change.status).toBe("succeeded");
    expect(change.nextState.cwd).toBe("/home/learner");
    expect(run("cd ../../../../").nextState.cwd).toBe("/");
    expect(run("ls").stdout).toBe("README.txt\nprojects\n");
    expect(run("ls -A").stdout).toBe(".hint\nREADME.txt\nprojects\n");
  });

  it.each([
    ["cd missing/..", "filesystem.not_found"],
    ["cd README.txt/..", "filesystem.not_directory"],
    ["cat README.txt/", "filesystem.not_directory"],
    ["cd ''", "filesystem.invalid_path"],
    ["ls --long", "filesystem.unsupported_option"],
    ["rm -rf /", "filesystem.unsupported_option"],
    ["cat -- -", "filesystem.unsupported_argument"],
    ["cat /etc/passwd", "filesystem.not_found"],
    ["rmdir projects/.", "filesystem.invalid_path"],
    ["mv projects/. /saved", "filesystem.invalid_path"],
    [`touch ${"a".repeat(49)}`, "filesystem.limit"],
    [`mkdir -p ${"a/".repeat(12)}b`, "filesystem.limit"],
  ])("rejects %s without changing the snapshot", (command, code) => {
    const result = run(command);
    expect(result).toMatchObject({
      status: "failed",
      error: { code },
      events: [],
    });
    expect(result.nextState).toBe(initialFilesystem);
  });

  it("creates parents, files and timestamp changes and preserves old snapshots", () => {
    const directory = run("mkdir -p work/day");
    expect(directory.events.map((event) => event.payload.path)).toEqual([
      "/home/learner/work",
      "/home/learner/work/day",
    ]);
    expect(initialFilesystem.entries["/home/learner/work"]).toBeUndefined();
    const empty = run("touch 'work/day/notes.txt'", directory.nextState);
    expect(run("cat work/day/notes.txt", empty.nextState).stdout).toBe("");
    const touched = run("touch README.txt", empty.nextState);
    expect(
      touched.nextState.entries["/home/learner/README.txt"]?.modifiedAt,
    ).toBe(context.occurredAt);
    expect(run("cat README.txt", touched.nextState).stdout).toBe(
      run("cat README.txt").stdout,
    );
    expect(run("mkdir -p work/day", directory.nextState).events).toHaveLength(
      0,
    );
  });

  it("bounds the number of parent creations even when the path backtracks", () => {
    const operand = Array.from({ length: 13 }, (_, i) => `d${i}/..`).join("/");
    const result = run(`mkdir -p ${operand}`);
    expect(result).toMatchObject({
      status: "failed",
      error: { code: "filesystem.limit" },
      events: [],
    });
    expect(result.nextState).toBe(initialFilesystem);
  });

  it("copies, overwrites, renames, and removes regular files", () => {
    const copied = run("cp README.txt projects");
    expect(run("cat projects/README.txt", copied.nextState).stdout).toBe(
      run("cat README.txt").stdout,
    );
    const renamed = run(
      "mv projects/README.txt projects/note.txt",
      copied.nextState,
    );
    const replaced = run("cp .hint projects/note.txt", renamed.nextState);
    expect(run("cat projects/note.txt", replaced.nextState).stdout).toBe(
      run("cat .hint").stdout,
    );
    expect(
      run("rm projects/note.txt", replaced.nextState).nextState.entries[
        "/home/learner/projects/note.txt"
      ],
    ).toBeUndefined();
    expect(run("rm projects").status).toBe("failed");
    expect(run("rmdir projects", renamed.nextState).status).toBe("failed");
    expect(run("rmdir .").status).toBe("failed");
    expect(
      run("rmdir projects").nextState.entries["/home/learner/projects"],
    ).toBeUndefined();
  });

  it("moves a directory subtree and updates cwd inside it", () => {
    const created = run("mkdir -p projects/demo");
    const entered = run("cd projects/demo", created.nextState);
    expect(run("mv .. /saved", entered.nextState).status).toBe("failed");
    const moved = run("mv /home/learner/projects /saved", entered.nextState);
    expect(moved.status).toBe("succeeded");
    expect(run("pwd", moved.nextState).stdout).toBe("/saved/demo\n");
    expect(moved.nextState.entries["/saved"]).toMatchObject({
      kind: "directory",
    });
    expect(run("mv /saved /saved/demo", moved.nextState).status).toBe("failed");
  });

  it("allows a new directory rename target with a trailing slash", () => {
    const created = run("touch projects/note.txt");
    const result = run("mv projects renamed/", created.nextState);
    expect(result.status).toBe("succeeded");
    expect(
      result.nextState.entries["/home/learner/renamed/note.txt"]?.kind,
    ).toBe("file");
    expect(run("mv README.txt absent/").status).toBe("failed");
  });

  it("projects ordered events to the same snapshots as execution", () => {
    const history = [
      "mkdir -p work/day",
      "cd work",
      "cp ../README.txt day/note.txt",
      "mv day renamed",
      "rm renamed/note.txt",
      "rmdir renamed",
    ];
    let state = initialFilesystem;
    for (const command of history) {
      const result = run(command, state);
      expect(result.status).toBe("succeeded");
      expect(result.events.reduce(applyFilesystemEvent, state)).toEqual(
        result.nextState,
      );
      expect(run(command, state)).toEqual(result);
      state = result.nextState;
    }
  });

  it("treats quoted shell metacharacters and option names as virtual data", () => {
    const named = run("touch -- '-note;safe'");
    expect(named.status).toBe("succeeded");
    expect(named.nextState.entries["/home/learner/-note;safe"]).toMatchObject({
      kind: "file",
    });
    expect(run("pwd ; cat README.txt").status).toBe("failed");
  });

  it("accepts exactly 96 entries and refuses an additional file atomically", () => {
    let state = initialFilesystem;
    for (let i = Object.keys(state.entries).length; i < 96; i++) {
      const result = run(`touch row-${i}`, state);
      expect(result.status).toBe("succeeded");
      state = result.nextState;
    }
    expect(Object.keys(state.entries)).toHaveLength(96);
    const overflow = run("touch extra", state);
    expect(overflow).toMatchObject({
      status: "failed",
      error: { code: "filesystem.limit" },
      events: [],
    });
    expect(overflow.nextState).toBe(state);
  });

  it("accepts the exact path and component limits", () => {
    const prefix = `/${Array.from({ length: 5 }, () => "a".repeat(48)).join("/")}`;
    const longestPath = `${prefix}/${"b".repeat(10)}`;
    expect(longestPath).toHaveLength(256);
    expect(run(`mkdir -p ${longestPath}`).status).toBe("succeeded");
    expect(run(`mkdir -p ${longestPath}c`)).toMatchObject({
      status: "failed",
      error: { code: "filesystem.limit" },
      events: [],
    });
    expect(run(`cd ${"./".repeat(64)}`).status).toBe("succeeded");
    expect(run(`cd ${"./".repeat(65)}`)).toMatchObject({
      status: "failed",
      error: { code: "filesystem.limit" },
    });
  });

  it("keeps seeded file contents within the documented byte ceiling", () => {
    const files = Object.values(initialFilesystem.entries).filter(
      (entry) => entry?.kind === "file",
    );
    expect(files.length).toBeGreaterThan(0);
    for (const entry of files) {
      expect(
        new TextEncoder().encode(entry.content).length,
      ).toBeLessThanOrEqual(2048);
    }
  });
});
