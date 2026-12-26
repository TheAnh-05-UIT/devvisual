import { describe, expect, it } from "vitest";
import {
  applyGitEvent,
  headCommit,
  initialGitRepository,
  runGitCommand,
} from "./git-repository";

const context = {
  executionId: "git-test",
  occurredAt: "2026-01-01T00:00:00.000Z",
};
function run(command: string, state = initialGitRepository) {
  return runGitCommand(state, command, context);
}

describe("Git lesson", () => {
  it("commits the staged version, preserving later working-tree edits", () => {
    const edit = run('edit README.md "Bản đã chọn"').nextState;
    expect(run("git status --short", edit).stdout).toBe(" M README.md\n");
    const added = run("git add README.md", edit).nextState;
    expect(run("git status --short", added).stdout).toBe("M  README.md\n");
    const later = run('edit README.md "Bản mới hơn"', added).nextState;
    expect(run("git status --short", later).stdout).toBe("MM README.md\n");

    const committed = run('git commit -m "Lưu bản đã chọn"', later);
    expect(committed.status).toBe("succeeded");
    expect(committed.nextState.commits.at(-1)?.files["README.md"]).toBe(
      "Bản đã chọn",
    );
    expect(committed.nextState.workingTree["README.md"]).toBe("Bản mới hơn");
    expect(added.workingTree["README.md"]).toBe("Bản đã chọn");
    expect(run("git status --short", committed.nextState).stdout).toBe(
      " M README.md\n",
    );
    expect(run("git log --oneline", committed.nextState).stdout).toBe(
      "c02 Lưu bản đã chọn\nc01 Khởi tạo bài thực hành\n",
    );
  });

  it("shows a new file as untracked and then staged before the commit", () => {
    const edit = run("edit notes.txt Nháp").nextState;
    expect(run("git status --short", edit).stdout).toBe("?? notes.txt\n");
    const added = run("git add notes.txt", edit).nextState;
    expect(run("git status --short", added).stdout).toBe("A  notes.txt\n");
    expect(run("git add notes.txt", added).nextState).toBe(added);
    const committed = run("git commit -m Ghi-chú", added).nextState;
    const status = run("git status --short", committed);
    expect(status.stdout).toBe("");
    expect(status.nextState).toBe(committed);
    expect(status.events).toEqual([]);
    expect(run("git log --oneline", committed).nextState).toBe(committed);
  });

  it("replays a history from its ordered facts and deterministic results", () => {
    function play() {
      const lines = [
        'edit notes.txt "a | b; c"',
        "git add notes.txt",
        'git commit -m "Thêm ghi chú"',
      ];
      let state = initialGitRepository;
      return lines.map((line, index) => {
        const result = runGitCommand(state, line, {
          ...context,
          executionId: `replay-${index}`,
        });
        state = result.nextState;
        return result;
      });
    }
    const results = play();
    expect(play()).toEqual(results);
    const events = results.flatMap(({ events }) => events);
    expect(events.map(({ type }) => type)).toEqual([
      "git.worktree.edited",
      "git.index.updated",
      "git.commit.created",
    ]);
    expect(events.reduce(applyGitEvent, initialGitRepository)).toEqual(
      results.at(-1)?.nextState,
    );
    expect(results[0]?.nextState.workingTree["notes.txt"]).toBe("a | b; c");
  });

  it.each([
    "git add notes.txt",
    "git add ../README.md",
    "edit /etc/passwd hi",
    "edit __proto__ hi",
    "git push origin main",
    "git status -s",
    "git commit -m init",
    'git commit -m " "',
  ])("rejects %s without effects", (command) => {
    const result = run(command);
    expect(result.status).toBe("failed");
    expect(result.nextState).toBe(initialGitRepository);
    expect(result.events).toEqual([]);
  });

  it("enforces text, message, and commit limits", () => {
    const text = "🦊".repeat(120);
    const edited = run(`edit notes.txt ${text}`);
    expect(edited.status).toBe("succeeded");
    expect(run(`edit notes.txt ${text}x`)).toMatchObject({
      status: "failed",
      error: { code: "git.text_limit" },
    });
    const added = run("git add notes.txt", edited.nextState).nextState;
    expect(run(`git commit -m ${text}x`, added)).toMatchObject({
      status: "failed",
      error: { code: "git.text_limit" },
    });
    let state = run(`git commit -m ${text}`, added).nextState;
    expect(state.commits).toHaveLength(2);
    for (let number = 2; number < 12; number += 1) {
      state = run(`edit notes.txt ${number}`, state).nextState;
      state = run("git add notes.txt", state).nextState;
      state = run("git commit -m ghi-chu", state).nextState;
    }
    expect(state.commits).toHaveLength(12);
    state = run("edit notes.txt next", state).nextState;
    state = run("git add notes.txt", state).nextState;
    const failed = run("git commit -m next", state);
    expect(failed).toMatchObject({
      status: "failed",
      error: { code: "git.history_limit" },
    });
    expect(failed.nextState).toBe(state);
    expect(failed.events).toEqual([]);
  });
});

describe("Git branch and merge lesson", () => {
  function play(lines: readonly string[], start = initialGitRepository) {
    let state = start;
    return lines.map((command, index) => {
      const result = runGitCommand(state, command, {
        ...context,
        executionId: `branches-${index}`,
      });
      state = result.nextState;
      return result;
    });
  }
  function after(...lines: string[]) {
    return play(lines).at(-1)!.nextState;
  }
  const topic = [
    "git branch topic",
    "git switch topic",
    "edit README.md from-topic",
    "git add README.md",
    "git commit -m topic-edit",
  ] as const;

  it("creates a ref at HEAD and fast-forwards without a new commit", () => {
    const created = run("git branch topic");
    expect(created.nextState).toMatchObject({
      currentBranch: "main",
      branches: { main: "c01", topic: "c01" },
    });
    expect(run("git branch", created.nextState).stdout).toBe(
      "* main\n  topic\n",
    );
    const switched = after(...topic);
    expect(switched).toMatchObject({
      currentBranch: "topic",
      branches: { main: "c01", topic: "c02" },
    });
    const main = run("git switch main", switched).nextState;
    expect(main.workingTree["README.md"]).toBe("Bản đầu");
    expect(run("git log --oneline", main).stdout).not.toContain("c02");
    const ff = run("git merge topic", main);
    expect(ff.events.map(({ type }) => type)).toEqual([
      "git.merge.fastforwarded",
    ]);
    expect(ff.nextState.commits).toHaveLength(2);
    expect(ff.nextState).toMatchObject({
      branches: { main: "c02", topic: "c02" },
      workingTree: { "README.md": "from-topic" },
    });
    const repeated = run("git merge topic", ff.nextState);
    expect(repeated.nextState).toBe(ff.nextState);
    expect(repeated.events).toEqual([]);
  });

  it("merges disjoint edits with both parent commits", () => {
    const state = after(
      ...topic,
      "git switch main",
      "edit notes.txt from-main",
      "git add notes.txt",
      "git commit -m main-note",
    );
    const merged = run("git merge topic", state);
    expect(merged.status).toBe("succeeded");
    expect(headCommit(merged.nextState)).toMatchObject({
      parents: ["c03", "c02"],
      files: { "README.md": "from-topic", "notes.txt": "from-main" },
    });
    expect(merged.nextState.workingTree).toEqual(merged.nextState.index);
    expect(run("git status --short", merged.nextState).stdout).toBe("");
    expect(run("git log --oneline", merged.nextState).stdout).toContain(
      "c02 topic-edit",
    );
  });

  it("retains conflict effects, then records a resolved merge with both parents", () => {
    const lines = [
      "git branch topic",
      "git switch topic",
      "edit README.md from-topic",
      "git add README.md",
      "edit notes.txt clean-note",
      "git add notes.txt",
      "git commit -m topic-edit",
      "git switch main",
      "edit README.md from-main",
      "git add README.md",
      "git commit -m main-edit",
      "git merge topic",
      "git add README.md",
      "git commit -m unresolved",
      "edit README.md resolved",
      "git add README.md",
      "git commit -m merged",
    ];
    const results = play(lines);
    const conflict = results[11]!;
    expect(conflict).toMatchObject({
      status: "failed",
      error: { code: "git.merge_conflict" },
    });
    expect(conflict.events.map(({ type }) => type)).toEqual([
      "git.merge.conflicted",
    ]);
    expect(conflict.nextState.branches.main).toBe("c03");
    expect(conflict.nextState.workingTree["README.md"]).toBe(
      "<<<<<<< HEAD\nfrom-main\n=======\nfrom-topic\n>>>>>>> topic",
    );
    expect(conflict.nextState.index["README.md"]).toBeUndefined();
    expect(conflict.nextState.index["notes.txt"]).toBe("clean-note");
    expect(run("git status --short", conflict.nextState).stdout).toBe(
      "UU README.md\nA  notes.txt\n",
    );
    expect(results[12]).toMatchObject({
      status: "failed",
      error: { code: "git.conflict_markers" },
    });
    expect(results[13]).toMatchObject({
      status: "failed",
      error: { code: "git.unresolved_conflicts" },
    });
    const resolved = results.at(-1)!.nextState;
    expect(resolved.merge).toBeNull();
    expect(headCommit(resolved)).toMatchObject({
      parents: ["c03", "c02"],
      files: { "README.md": "resolved", "notes.txt": "clean-note" },
    });
    expect(results[10]?.nextState.workingTree["README.md"]).toBe("from-main");
    expect(
      results
        .flatMap(({ events }) => events)
        .reduce(applyGitEvent, initialGitRepository),
    ).toEqual(resolved);
    expect(play(lines)).toEqual(results);
  });

  it("labels add/add conflicts and completes a resolution that keeps the current tree", () => {
    const state = after(
      "git branch topic",
      "git switch topic",
      "edit notes.txt other",
      "git add notes.txt",
      "git commit -m other",
      "git switch main",
      "edit notes.txt mine",
      "git add notes.txt",
      "git commit -m mine",
      "git merge topic",
    );
    expect(run("git status --short", state).stdout).toBe("AA notes.txt\n");
    const resolved = play(
      ["edit notes.txt mine", "git add notes.txt", "git commit -m merge"],
      state,
    ).at(-1)!;
    expect(resolved.status).toBe("succeeded");
    expect(headCommit(resolved.nextState).parents).toEqual(["c03", "c02"]);
    expect(headCommit(resolved.nextState).files["notes.txt"]).toBe("mine");
  });

  it("rejects duplicate, missing, and unsafe branch operations unchanged", () => {
    const state = after("git branch topic", "edit README.md dirty");
    expect(run("git switch topic")).toMatchObject({
      status: "failed",
      error: { code: "git.missing_branch" },
      nextState: initialGitRepository,
      events: [],
    });
    for (const [line, code] of [
      ["git branch topic", "git.branch_exists"],
      ["git branch ../../main", "git.invalid_arguments"],
      ["git switch missing", "git.invalid_arguments"],
      ["git switch topic", "git.dirty_tree"],
      ["git merge topic", "git.dirty_tree"],
      ["git merge --abort", "git.invalid_arguments"],
    ] as const) {
      expect(run(line, state)).toMatchObject({
        status: "failed",
        error: { code },
        nextState: state,
        events: [],
      });
    }
  });

  it("keeps branch commands in the branch lesson", () => {
    const result = runGitCommand(
      initialGitRepository,
      "git branch topic",
      context,
      "staging",
    );
    expect(result).toMatchObject({
      status: "failed",
      error: { code: "git.unsupported_command" },
      nextState: initialGitRepository,
      events: [],
    });
  });
});

describe("Git output", () => {
  const play = (...commands: string[]) => {
    let state = initialGitRepository;
    return commands.map((command, index) => {
      const result = runGitCommand(state, command, {
        executionId: `out-${index}`,
        occurredAt: "2000-01-01T00:00:00.000Z",
      });
      state = result.nextState;
      return result;
    });
  };

  // Compared with Git on a repository that holds the same change.
  it("prints what git prints for a commit and for nothing to commit", () => {
    const [, unstaged, , committed, clean] = play(
      'edit README.md "B"',
      'git commit -m "x"',
      "git add README.md",
      'git commit -m "x"',
      "git status",
    );
    expect(unstaged!.stdout).toContain("no changes added to commit");
    expect(committed!.stdout).toBe(
      "[main c02] x\n 1 file changed, 1 insertion(+), 1 deletion(-)\n",
    );
    expect(clean!.stdout).toBe(
      "On branch main\nnothing to commit, working tree clean\n",
    );
  });

  it("reports a conflict and a fast-forward in git's words", () => {
    const results = play(
      "git branch topic",
      "git switch topic",
      'edit README.md "T"',
      "git add README.md",
      'git commit -m "t"',
      "git switch main",
      "git merge topic",
      'edit README.md "M"',
      "git add README.md",
      'git commit -m "m"',
      "git merge topic",
    );
    expect(results[6]!.stdout).toContain("Updating c01..c02\nFast-forward");
    expect(results[10]!.stdout).toBe("Already up to date.\n");
  });
});
