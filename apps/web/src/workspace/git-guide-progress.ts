import {
  parseCommand,
  type CommandExecutionResult,
} from "@devvisual/simulation-core";
import type { GitGuide } from "../learning/git-guide";
import {
  gitMergeBase,
  headCommit,
  type GitRepository,
} from "./git-repository/git-repository";

const README = "README.md";

function hasTwoChanges(state: GitRepository) {
  const staged = state.index[README];
  return (
    staged !== undefined &&
    headCommit(state).files[README] !== staged &&
    state.workingTree[README] !== staged
  );
}

function isResolution(text: string | undefined) {
  return text !== undefined && !/^(?:<{7}|={7}|>{7})/mu.test(text);
}

function hasReadmeConflict(state: GitRepository, target = state.merge?.target) {
  if (state.currentBranch !== "main" || target !== state.branches.topic)
    return false;
  const topic = state.commits.find(({ id }) => id === target);
  if (!topic) return false;
  const head = headCommit(state);
  const base = gitMergeBase(state, head.id, topic.id);
  return (
    head.files[README] !== topic.files[README] &&
    head.files[README] !== base.files[README] &&
    topic.files[README] !== base.files[README]
  );
}

export function canCompleteGitStep(
  check: GitGuide["steps"][number]["check"] | undefined,
  command: string,
  result: CommandExecutionResult<GitRepository>,
  before: GitRepository,
): boolean {
  const state = result.nextState;
  if (result.status === "failed") {
    return (
      check === "readme-conflict" &&
      result.error.code === "git.merge_conflict" &&
      state.currentBranch === "main" &&
      state.merge?.target === before.branches.topic &&
      state.branches.main === before.branches.main &&
      Boolean(state.merge?.conflicts.some(({ path }) => path === README)) &&
      result.events.some(
        ({ type, payload }) =>
          type === "git.merge.conflicted" && payload.branch === "topic",
      )
    );
  }
  const edited = () =>
    result.events.some(
      ({ type, payload }) =>
        type === "git.worktree.edited" && payload.path === README,
    );
  const staged = () =>
    result.events.some(
      ({ type, payload }) =>
        type === "git.index.updated" && payload.path === README,
    );
  const committed = () =>
    result.events.some(({ type }) => type === "git.commit.created") &&
    headCommit(state).files[README] !== headCommit(before).files[README];
  const switched = (branch: "main" | "topic") =>
    state.currentBranch === branch &&
    result.events.some(
      ({ type, payload }) =>
        type === "git.branch.switched" && payload.branch === branch,
    );

  switch (check) {
    case "readme-edited":
      return (
        edited() && state.index[README] === headCommit(state).files[README]
      );
    case "readme-staged":
      return (
        staged() && state.index[README] !== headCommit(state).files[README]
      );
    case "readme-edited-again":
      return edited() && hasTwoChanges(state);
    case "both-changes-reported": {
      const parsed = parseCommand(command);
      return (
        parsed.ok &&
        parsed.command.name === "git" &&
        parsed.command.args.length === 2 &&
        parsed.command.args[0] === "status" &&
        parsed.command.args[1] === "--short" &&
        hasTwoChanges(state)
      );
    }
    case "staged-snapshot-committed":
      return (
        committed() &&
        hasTwoChanges(before) &&
        headCommit(state).files[README] === before.index[README] &&
        state.workingTree[README] === before.workingTree[README]
      );
    case "topic-created":
      return (
        state.currentBranch === "main" &&
        state.branches.topic === state.branches.main &&
        result.events.some(
          ({ type, payload }) =>
            type === "git.branch.created" && payload.branch === "topic",
        )
      );
    case "topic-selected":
      return switched("topic");
    case "topic-committed":
      return state.currentBranch === "topic" && committed();
    case "main-selected":
      return switched("main");
    case "main-committed":
      return committed() && hasReadmeConflict(state, state.branches.topic);
    case "readme-resolved":
      return (
        edited() &&
        hasReadmeConflict(state) &&
        isResolution(state.workingTree[README])
      );
    case "resolution-staged":
      return (
        staged() &&
        state.merge !== null &&
        hasReadmeConflict(state) &&
        !state.merge.conflicts.some(({ path }) => path === README) &&
        isResolution(state.index[README])
      );
    case "merge-committed": {
      const pending = before.merge;
      const head = headCommit(state);
      return (
        pending?.conflicts.length === 0 &&
        hasReadmeConflict(before) &&
        state.merge === null &&
        head.parents.length === 2 &&
        head.parents[0] === headCommit(before).id &&
        head.parents[1] === pending.target &&
        head.files[README] === before.index[README] &&
        isResolution(head.files[README]) &&
        result.events.some(({ type }) => type === "git.commit.created")
      );
    }
    default:
      return false;
  }
}
