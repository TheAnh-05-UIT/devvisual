import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
  type HandlerOutcome,
} from "@devvisual/simulation-core";

export const GIT_LESSON_PATHS = ["README.md", "notes.txt"] as const;
export const GIT_LESSON_BRANCHES = ["main", "topic"] as const;
type LessonPath = (typeof GIT_LESSON_PATHS)[number];
type Branch = (typeof GIT_LESSON_BRANCHES)[number];
export type GitLesson = "staging" | "branching";
type FileSnapshot = Readonly<Partial<Record<LessonPath, string>>>;
type LessonCommit = Readonly<{
  id: string;
  message: string;
  files: FileSnapshot;
  parents: readonly string[];
}>;
type Conflict = Readonly<{ path: LessonPath; status: "AA" | "UU" }>;

export type GitRepository = Readonly<{
  workingTree: FileSnapshot;
  index: FileSnapshot;
  commits: readonly [LessonCommit, ...LessonCommit[]];
  branches: Readonly<{ main: string; topic?: string }>;
  currentBranch: Branch;
  merge: Readonly<{ target: string; conflicts: readonly Conflict[] }> | null;
}>;

const TEXT_LIMIT = 120;
const HISTORY_LIMIT = 12;
const INITIAL_FILES = Object.freeze({ "README.md": "Bản đầu" });
export const initialGitRepository: GitRepository = Object.freeze({
  workingTree: INITIAL_FILES,
  index: INITIAL_FILES,
  branches: Object.freeze({ main: "c01" }),
  currentBranch: "main",
  merge: null,
  commits: Object.freeze([
    Object.freeze({
      id: "c01",
      message: "Khởi tạo bài thực hành",
      files: INITIAL_FILES,
      parents: Object.freeze([]),
    }),
  ] as const),
});

export function headCommit(state: GitRepository) {
  return commitById(state, state.branches[state.currentBranch]);
}

function commitById(
  state: GitRepository,
  id: string | undefined,
): LessonCommit {
  const commit = state.commits.find((item) => item.id === id);
  if (!commit) throw new Error("Missing commit in the Git lesson snapshot.");
  return commit;
}

function ancestors(state: GitRepository, start: string) {
  const seen = new Set<string>();
  const pending = [start];
  while (pending.length) {
    const id = pending.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    pending.push(...commitById(state, id).parents);
  }
  return seen;
}

export function gitMergeBase(
  state: GitRepository,
  left: string,
  right: string,
) {
  const ours = ancestors(state, left);
  const theirs = ancestors(state, right);
  return state.commits
    .filter(({ id }) => ours.has(id) && theirs.has(id))
    .at(-1)!;
}

function mergeFiles(
  base: FileSnapshot,
  ours: FileSnapshot,
  theirs: FileSnapshot,
  branch: Branch,
) {
  const files: Partial<Record<LessonPath, string>> = {};
  const markers: Partial<Record<LessonPath, string>> = {};
  const conflicts: Conflict[] = [];
  for (const path of GIT_LESSON_PATHS) {
    const left = ours[path];
    const right = theirs[path];
    if (left === right || right === base[path] || left === base[path]) {
      const merged = left === base[path] ? right : left;
      if (merged !== undefined) files[path] = merged;
    } else {
      conflicts.push(
        Object.freeze({ path, status: base[path] === undefined ? "AA" : "UU" }),
      );
      markers[path] =
        `<<<<<<< HEAD\n${left ?? ""}\n=======\n${right ?? ""}\n>>>>>>> ${branch}`;
    }
  }
  return {
    index: Object.freeze(files),
    workingTree: Object.freeze({ ...files, ...markers }),
    conflicts: Object.freeze(conflicts),
  };
}

function recordCommit(
  state: GitRepository,
  id: string,
  message: string,
  parents: readonly string[],
): GitRepository {
  const commit = Object.freeze({
    id,
    message,
    files: state.index,
    parents: Object.freeze(parents),
  });
  return Object.freeze({
    ...state,
    branches: Object.freeze({ ...state.branches, [state.currentBranch]: id }),
    commits: Object.freeze([...state.commits, commit] as const),
    merge: null,
  });
}

function isLessonPath(value: unknown): value is LessonPath {
  return GIT_LESSON_PATHS.some((path) => path === value);
}

export function applyGitEvent(
  state: GitRepository,
  { type, payload }: DomainEvent,
): GitRepository {
  const { path, text, id, message, branch, base, target } = payload;
  if (
    type === "git.branch.created" &&
    branch === "topic" &&
    typeof id === "string"
  ) {
    return Object.freeze({
      ...state,
      branches: Object.freeze({ ...state.branches, topic: id }),
    });
  }
  if (
    type === "git.branch.switched" &&
    (branch === "main" || branch === "topic") &&
    typeof id === "string"
  ) {
    const { files } = commitById(state, id);
    return Object.freeze({
      ...state,
      currentBranch: branch,
      index: files,
      workingTree: files,
    });
  }
  if (type === "git.merge.fastforwarded" && typeof id === "string") {
    const { files } = commitById(state, id);
    return Object.freeze({
      ...state,
      branches: Object.freeze({ ...state.branches, [state.currentBranch]: id }),
      index: files,
      workingTree: files,
    });
  }
  if (
    (type === "git.merge.conflicted" || type === "git.merge.committed") &&
    (branch === "main" || branch === "topic") &&
    typeof base === "string" &&
    typeof target === "string"
  ) {
    const head = headCommit(state);
    const { index, workingTree, conflicts } = mergeFiles(
      commitById(state, base).files,
      head.files,
      commitById(state, target).files,
      branch,
    );
    const merged = { ...state, index, workingTree };
    if (type === "git.merge.conflicted") {
      return Object.freeze({
        ...merged,
        merge: Object.freeze({ target, conflicts }),
      });
    }
    if (typeof id === "string" && typeof message === "string") {
      return recordCommit(merged, id, message, [head.id, target]);
    }
    return state;
  }
  if (
    type === "git.commit.created" &&
    typeof id === "string" &&
    typeof message === "string"
  ) {
    const head = headCommit(state).id;
    return recordCommit(
      state,
      id,
      message,
      state.merge ? [head, state.merge.target] : [head],
    );
  }
  const snapshot =
    type === "git.worktree.edited"
      ? "workingTree"
      : type === "git.index.updated"
        ? "index"
        : null;
  if (!snapshot || !isLessonPath(path) || typeof text !== "string")
    return state;
  return Object.freeze({
    ...state,
    [snapshot]: Object.freeze({ ...state[snapshot], [path]: text }),
    merge:
      snapshot === "index" && state.merge
        ? Object.freeze({
            ...state.merge,
            conflicts: Object.freeze(
              state.merge.conflicts.filter((entry) => entry.path !== path),
            ),
          })
        : state.merge,
  });
}

function succeed(
  state: GitRepository,
  stdout = "",
  event?: DomainEvent,
): HandlerOutcome<GitRepository> {
  return {
    status: "succeeded",
    nextState: event ? applyGitEvent(state, event) : state,
    events: event ? [event] : [],
    output: { stdout, stderr: "" },
  };
}

function fail(
  state: GitRepository,
  code: string,
  message: string,
  event?: DomainEvent,
  stdout = "",
): HandlerOutcome<GitRepository> {
  return {
    status: "failed",
    code: `git.${code}`,
    message,
    nextState: event ? applyGitEvent(state, event) : state,
    events: event ? [event] : [],
    output: { stdout, stderr: "" },
  };
}

const edit: CommandHandler<GitRepository> = ({
  args: [path, text, ...rest],
  state,
}) => {
  if (!isLessonPath(path) || text === undefined || rest.length)
    return fail(
      state,
      "invalid_arguments",
      'Dùng edit README.md "Nội dung" hoặc edit notes.txt "Nội dung".',
    );
  if ([...text].length > TEXT_LIMIT)
    return fail(
      state,
      "text_limit",
      `Nội dung tệp tối đa ${TEXT_LIMIT} ký tự.`,
    );
  if (state.workingTree[path] === text) return succeed(state);
  return succeed(state, "", {
    type: "git.worktree.edited",
    payload: { path, text },
  });
};

function shortStatus(state: GitRepository) {
  const { files } = headCommit(state);
  const tracked: string[] = [];
  const untracked: string[] = [];
  for (const path of GIT_LESSON_PATHS) {
    const staged = state.index[path];
    const working = state.workingTree[path];
    const conflict = state.merge?.conflicts.find(
      (entry) => entry.path === path,
    );
    if (conflict) {
      tracked.push(`${conflict.status} ${path}\n`);
    } else if (staged === undefined && working !== undefined) {
      untracked.push(`?? ${path}\n`);
    } else if (staged !== files[path] || working !== staged) {
      const indexCode =
        staged === files[path] ? " " : files[path] === undefined ? "A" : "M";
      const worktreeCode = working === staged ? " " : "M";
      tracked.push(`${indexCode}${worktreeCode} ${path}\n`);
    }
  }
  return [...tracked, ...untracked].join("");
}

/** The long form of git status, without the parts about remotes. */
function longStatus(state: GitRepository) {
  const { files } = headCommit(state);
  const conflicts = state.merge?.conflicts ?? [];
  const settled = GIT_LESSON_PATHS.filter(
    (path) => !conflicts.some((entry) => entry.path === path),
  );
  const entry = (label: string, path: string) =>
    `\t${`${label}:`.padEnd(12)}${path}`;
  const staged = settled
    .filter(
      (path) =>
        state.index[path] !== undefined && state.index[path] !== files[path],
    )
    .map((path) =>
      entry(files[path] === undefined ? "new file" : "modified", path),
    );
  const changed = settled
    .filter(
      (path) =>
        state.index[path] !== undefined &&
        state.index[path] !== state.workingTree[path],
    )
    .map((path) => entry("modified", path));
  const untracked = settled
    .filter(
      (path) =>
        state.index[path] === undefined &&
        state.workingTree[path] !== undefined,
    )
    .map((path) => `\t${path}`);
  const sections = [
    `On branch ${state.currentBranch}`,
    ...(state.merge
      ? [
          conflicts.length
            ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")'
            : "All conflicts fixed but you are still merging.",
        ]
      : []),
    ...(staged.length ? ["Changes to be committed:", ...staged, ""] : []),
    ...(conflicts.length
      ? [
          "Unmerged paths:",
          ...conflicts.map(({ path }) => entry("both modified", path)),
          "",
        ]
      : []),
    ...(changed.length
      ? ["Changes not staged for commit:", ...changed, ""]
      : []),
    ...(untracked.length ? ["Untracked files:", ...untracked, ""] : []),
  ];
  if (!staged.length && !state.merge)
    sections.push(
      changed.length
        ? 'no changes added to commit (use "git add" and/or "git commit -a")'
        : untracked.length
          ? 'nothing added to commit but untracked files present (use "git add" to track)'
          : "nothing to commit, working tree clean",
    );
  return `${sections.join("\n").trimEnd()}\n`;
}

/** The summary git prints after a commit. Every lesson file has one line. */
function diffStat(before: FileSnapshot, after: FileSnapshot) {
  const paths = GIT_LESSON_PATHS.filter((path) => before[path] !== after[path]);
  const removed = paths.filter((path) => before[path] !== undefined).length;
  const lines = (count: number, noun: string, sign: string) =>
    `, ${count} ${noun}${count === 1 ? "" : "s"}(${sign})`;
  return ` ${paths.length} file${paths.length === 1 ? "" : "s"} changed${lines(paths.length, "insertion", "+")}${removed ? lines(removed, "deletion", "-") : ""}\n`;
}

function stageFile(state: GitRepository, args: readonly string[]) {
  const [path] = args;
  if (
    args.length === 1 &&
    path &&
    !path.startsWith("-") &&
    path !== "." &&
    !isLessonPath(path)
  )
    return fail(
      state,
      "invalid_arguments",
      `fatal: pathspec '${path}' did not match any files. Bài có README.md và notes.txt.`,
    );
  if (args.length !== 1 || !isLessonPath(path))
    return fail(
      state,
      "invalid_arguments",
      "Dùng git add với README.md hoặc notes.txt.",
    );
  const text = state.workingTree[path];
  if (text === undefined)
    return fail(
      state,
      "missing_file",
      `fatal: pathspec '${path}' did not match any files. Tệp này chưa có trong thư mục làm việc.`,
    );
  if (
    state.merge?.conflicts.some((entry) => entry.path === path) &&
    text.includes("\n")
  )
    return fail(
      state,
      "conflict_markers",
      "Dùng edit để thay nội dung có dấu xung đột, rồi chạy git add.",
    );
  if (text === state.index[path]) return succeed(state);
  return succeed(state, "", {
    type: "git.index.updated",
    payload: { path, text },
  });
}

function nextCommitId(state: GitRepository) {
  return `c${String(state.commits.length + 1).padStart(2, "0")}`;
}

function historyLimit(state: GitRepository) {
  return fail(
    state,
    "history_limit",
    `Bài học lưu tối đa ${HISTORY_LIMIT} commit. Hãy đặt lại phiên để tiếp tục.`,
  );
}

function commitIndex(state: GitRepository, args: readonly string[]) {
  const [flag, text] = args;
  const message = text?.trim();
  if (args.length !== 2 || flag !== "-m" || !message)
    return fail(state, "invalid_arguments", 'Dùng git commit -m "Thông điệp".');
  if ([...(text ?? "")].length > TEXT_LIMIT)
    return fail(
      state,
      "text_limit",
      `Thông điệp commit tối đa ${TEXT_LIMIT} ký tự.`,
    );
  const { files } = headCommit(state);
  if (state.merge?.conflicts.length)
    return fail(
      state,
      "unresolved_conflicts",
      "error: Committing is not possible because you have unmerged files. Hãy xử lý và đưa các tệp xung đột vào index trước khi commit.",
    );
  if (
    !state.merge &&
    GIT_LESSON_PATHS.every((path) => files[path] === state.index[path])
  )
    return fail(
      state,
      "nothing_staged",
      "Index chưa có thay đổi để commit. Dùng git add trước.",
      undefined,
      longStatus(state),
    );
  if (state.commits.length >= HISTORY_LIMIT) return historyLimit(state);
  const id = nextCommitId(state);
  return succeed(
    state,
    `[${state.currentBranch} ${id}] ${message}\n${state.merge ? "" : diffStat(files, state.index)}`,
    { type: "git.commit.created", payload: { id, message } },
  );
}

function manageBranch(state: GitRepository, args: readonly string[]) {
  if (!args.length) {
    const names = GIT_LESSON_BRANCHES.filter(
      (branch) => state.branches[branch],
    );
    return succeed(
      state,
      names
        .map(
          (branch) =>
            `${branch === state.currentBranch ? "*" : " "} ${branch}\n`,
        )
        .join(""),
    );
  }
  if (args.length !== 1 || args[0] !== "topic")
    return fail(
      state,
      "invalid_arguments",
      "Dùng git branch để liệt kê hoặc git branch topic để tạo nhánh trong bài.",
    );
  if (state.branches.topic)
    return fail(
      state,
      "branch_exists",
      "fatal: a branch named 'topic' already exists. Nhánh topic đã tồn tại.",
    );
  return succeed(state, "", {
    type: "git.branch.created",
    payload: { branch: "topic", id: headCommit(state).id },
  });
}

function changeBranch(
  state: GitRepository,
  command: "switch" | "merge",
  args: readonly string[],
) {
  const [branch] = args;
  if (args.length !== 1 || (branch !== "main" && branch !== "topic"))
    return fail(
      state,
      "invalid_arguments",
      `Dùng git ${command} với nhánh main hoặc topic.`,
    );
  const target = state.branches[branch];
  if (!target)
    return fail(
      state,
      "missing_branch",
      `${command === "switch" ? `fatal: invalid reference: ${branch}` : `merge: ${branch} - not something we can merge`}. Nhánh này chưa tồn tại.`,
    );
  if (state.merge)
    return fail(
      state,
      "merge_in_progress",
      "Hãy hoàn tất lượt hợp nhất hiện tại trước.",
    );
  if (command === "switch" && branch === state.currentBranch)
    return succeed(state, `Already on '${branch}'\n`);
  if (shortStatus(state))
    return fail(
      state,
      "dirty_tree",
      "Bài học yêu cầu index và thư mục làm việc sạch trước khi chuyển hoặc hợp nhất nhánh.",
    );
  if (command === "switch")
    return succeed(state, `Switched to branch '${branch}'\n`, {
      type: "git.branch.switched",
      payload: { branch, id: target },
    });

  const head = headCommit(state);
  const base = gitMergeBase(state, head.id, target);
  if (base.id === target) return succeed(state, "Already up to date.\n");
  if (base.id === head.id)
    return succeed(
      state,
      `Updating ${head.id}..${target}\nFast-forward\n${diffStat(head.files, commitById(state, target).files)}`,
      {
        type: "git.merge.fastforwarded",
        payload: { branch, id: target },
      },
    );
  if (state.commits.length >= HISTORY_LIMIT) return historyLimit(state);

  const { conflicts } = mergeFiles(
    base.files,
    head.files,
    commitById(state, target).files,
    branch,
  );
  const payload = { branch, base: base.id, target };
  if (conflicts.length) {
    return fail(
      state,
      "merge_conflict",
      "Có xung đột. Dùng git status --short, edit và git add để xử lý từng tệp, rồi commit.",
      { type: "git.merge.conflicted", payload },
      [
        ...conflicts.map(
          ({ path }) =>
            `Auto-merging ${path}\nCONFLICT (content): Merge conflict in ${path}\n`,
        ),
        "Automatic merge failed; fix conflicts and then commit the result.\n",
      ].join(""),
    );
  }
  const id = nextCommitId(state);
  const message = `Merge branch '${branch}'`;
  return succeed(state, "Merge made by the 'ort' strategy.\n", {
    type: "git.merge.committed",
    payload: { ...payload, id, message },
  });
}

const git: CommandHandler<GitRepository> = ({
  args: [command, ...args],
  state,
}) => {
  if (command === "add") return stageFile(state, args);
  if (command === "commit") return commitIndex(state, args);
  if (command === "status" && args.length === 1 && args[0] === "--short")
    return succeed(state, shortStatus(state));
  if (command === "status" && !args.length)
    return succeed(state, longStatus(state));
  if (command === "log" && args.length === 1 && args[0] === "--oneline") {
    const reachable = ancestors(state, headCommit(state).id);
    return succeed(
      state,
      state.commits
        .filter(({ id }) => reachable.has(id))
        .reverse()
        .map(({ id, message }) => `${id} ${message}\n`)
        .join(""),
    );
  }
  return fail(
    state,
    "unsupported_command",
    "Thử git status, git status --short, git add, git commit -m hoặc git log --oneline. Các lệnh nhánh có trong bài Nhánh và hợp nhất.",
  );
};

const gitWithBranches: CommandHandler<GitRepository> = (input) => {
  const [command, ...args] = input.args;
  if (command === "branch") return manageBranch(input.state, args);
  if (command === "switch" || command === "merge")
    return changeBranch(input.state, command, args);
  return git(input);
};

const registries = {
  staging: createCommandRegistry<GitRepository>([
    { name: "edit", handler: edit },
    { name: "git", handler: git },
  ]),
  branching: createCommandRegistry<GitRepository>([
    { name: "edit", handler: edit },
    { name: "git", handler: gitWithBranches },
  ]),
};

export function runGitCommand(
  state: GitRepository,
  commandLine: string,
  context: ExecutionContext,
  lesson: GitLesson = "branching",
) {
  return executeCommand({
    registry: registries[lesson],
    state,
    commandLine,
    context,
  });
}
