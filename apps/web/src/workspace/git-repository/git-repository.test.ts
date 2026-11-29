import { describe, expect, it } from "vitest";
import {
  applyGitEvent,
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
