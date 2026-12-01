import { describe, expect, it } from "vitest";
import { canCompleteGitStep } from "./git-guide-progress";
import {
  initialGitRepository,
  runGitCommand,
  type GitRepository,
} from "./git-repository/git-repository";

const context = {
  executionId: "guided-git",
  occurredAt: "2000-01-01T00:00:00.000Z",
};

function after(commands: readonly string[], state = initialGitRepository) {
  return commands.reduce(
    (prior, command) => runGitCommand(prior, command, context).nextState,
    state,
  );
}

function advances(
  check: Parameters<typeof canCompleteGitStep>[0],
  before: GitRepository,
  command: string,
) {
  return canCompleteGitStep(
    check,
    command,
    runGitCommand(before, command, context),
    before,
  );
}

describe("guided Git evidence", () => {
  it("requires read-only output that shows both comparisons for README", () => {
    const staged = after(["edit README.md First", "git add README.md"]);
    const edited = after(["edit README.md Second"], staged);
    expect(
      advances("both-changes-reported", staged, "git status --short"),
    ).toBe(false);
    expect(advances("both-changes-reported", edited, "git log --oneline")).toBe(
      false,
    );
    expect(
      advances("both-changes-reported", edited, "git 'status' --short"),
    ).toBe(true);
  });

  it("requires a commit of a staged README that differs from the latest edit", () => {
    const edited = after([
      "edit README.md First",
      "git add README.md",
      "edit README.md Second",
    ]);
    const restaged = after(["git add README.md"], edited);
    expect(
      advances("staged-snapshot-committed", restaged, "git commit -m Wrong"),
    ).toBe(false);
    expect(
      advances("staged-snapshot-committed", edited, "git commit -m Selected"),
    ).toBe(true);
  });

  it("requires the topic to change README and a conflict on README", () => {
    const topic = after(["git branch topic", "git switch topic"]);
    const notes = after(["edit notes.txt Side", "git add notes.txt"], topic);
    expect(advances("topic-committed", notes, "git commit -m Notes")).toBe(
      false,
    );
    const same = after([
      "git branch topic",
      "git switch topic",
      "edit README.md Same",
      "git add README.md",
      "git commit -m Topic",
      "git switch main",
      "edit README.md Same",
      "git add README.md",
    ]);
    expect(advances("main-committed", same, "git commit -m Same")).toBe(false);
    const fastForward = after([
      "git branch topic",
      "git switch topic",
      "edit README.md Topic",
      "git add README.md",
      "git commit -m Topic",
      "git switch main",
    ]);
    expect(advances("readme-conflict", fastForward, "git merge topic")).toBe(
      false,
    );
    const alreadyIntegrated = after(
      ["git merge topic", "edit README.md Main", "git add README.md"],
      fastForward,
    );
    expect(
      advances("main-committed", alreadyIntegrated, "git commit -m Early"),
    ).toBe(false);
  });

  it("rejects unresolved content and accepts a modeled conflict with both parents", () => {
    const divergent = after([
      "git branch topic",
      "git switch topic",
      "edit README.md Topic",
      "git add README.md",
      "git commit -m Topic",
      "git switch main",
      "edit README.md Main",
      "git add README.md",
      "git commit -m Main",
    ]);
    expect(advances("readme-conflict", divergent, "git merge topic")).toBe(
      true,
    );
    const conflict = after(["git merge topic"], divergent);
    expect(
      advances("readme-resolved", conflict, 'edit README.md "<<<<<<< HEAD"'),
    ).toBe(false);
    expect(advances("resolution-staged", conflict, "git add README.md")).toBe(
      false,
    );
    expect(advances("merge-committed", conflict, "git commit -m Merge")).toBe(
      false,
    );
    expect(advances("readme-resolved", conflict, "edit README.md Both")).toBe(
      true,
    );
    const resolved = after(["edit README.md Both"], conflict);
    expect(advances("resolution-staged", resolved, "git add README.md")).toBe(
      true,
    );
    const staged = after(["git add README.md"], resolved);
    expect(advances("merge-committed", staged, "git commit -m Integrate")).toBe(
      true,
    );
    const stagedMarkers = after(
      [
        'edit README.md "<<<<<<< HEAD"',
        "git add README.md",
        "edit README.md Both",
      ],
      resolved,
    );
    expect(
      advances("resolution-staged", stagedMarkers, "git add README.md"),
    ).toBe(true);
  });

  it("credits staging README while a second conflict still needs resolution", () => {
    const conflict = after([
      "git branch topic",
      "git switch topic",
      "edit README.md Topic",
      "git add README.md",
      "edit notes.txt Topic",
      "git add notes.txt",
      "git commit -m Topic",
      "git switch main",
      "edit README.md Main",
      "git add README.md",
      "edit notes.txt Main",
      "git add notes.txt",
      "git commit -m Main",
      "git merge topic",
      "edit README.md Both",
    ]);
    expect(advances("resolution-staged", conflict, "git add README.md")).toBe(
      true,
    );
    const remaining = after(["git add README.md"], conflict);
    expect(
      advances("merge-committed", remaining, "git commit -m TooEarly"),
    ).toBe(false);
    const ready = after(
      ["edit notes.txt Both", "git add notes.txt"],
      remaining,
    );
    expect(advances("merge-committed", ready, "git commit -m Merge")).toBe(
      true,
    );
  });

  it("cannot finish a README exercise in a later notes-only merge", () => {
    const later = after([
      "git branch topic",
      "git switch topic",
      "edit README.md Topic",
      "git add README.md",
      "git commit -m Topic",
      "git switch main",
      "edit README.md Main",
      "git add README.md",
      "git commit -m Main",
      "git merge topic",
      'edit README.md "<<<<<<< HEAD"',
      "git add README.md",
      "git commit -m Incorrect",
      "edit notes.txt Main",
      "git add notes.txt",
      "git commit -m Main-note",
      "git switch topic",
      "edit notes.txt Topic",
      "git add notes.txt",
      "git commit -m Topic-note",
      "git switch main",
      "git merge topic",
    ]);
    expect(later.merge?.conflicts.map(({ path }) => path)).toEqual([
      "notes.txt",
    ]);
    expect(advances("readme-resolved", later, "edit README.md Both")).toBe(
      false,
    );
    const edited = after(["edit README.md Both"], later);
    expect(advances("resolution-staged", edited, "git add README.md")).toBe(
      false,
    );
    const ready = after(
      ["git add README.md", "edit notes.txt Both", "git add notes.txt"],
      edited,
    );
    expect(advances("merge-committed", ready, "git commit -m Merge")).toBe(
      false,
    );
  });
});
