import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
  type HandlerOutcome,
} from "@devvisual/simulation-core";

export const GIT_LESSON_PATHS = ["README.md", "notes.txt"] as const;
type LessonPath = (typeof GIT_LESSON_PATHS)[number];
type FileSnapshot = Readonly<Partial<Record<LessonPath, string>>>;
type LessonCommit = Readonly<{
  id: string;
  message: string;
  files: FileSnapshot;
}>;

export type GitRepository = Readonly<{
  workingTree: FileSnapshot;
  index: FileSnapshot;
  commits: readonly [LessonCommit, ...LessonCommit[]];
}>;

const TEXT_LIMIT = 120;
const HISTORY_LIMIT = 12;
const INITIAL_FILES = Object.freeze({ "README.md": "Bản đầu" });
export const initialGitRepository: GitRepository = Object.freeze({
  workingTree: INITIAL_FILES,
  index: INITIAL_FILES,
  commits: Object.freeze([
    Object.freeze({
      id: "c01",
      message: "Khởi tạo bài thực hành",
      files: INITIAL_FILES,
    }),
  ] as const),
});

export function headCommit(state: GitRepository) {
  return state.commits.at(-1) ?? state.commits[0];
}

function isLessonPath(value: unknown): value is LessonPath {
  return GIT_LESSON_PATHS.some((path) => path === value);
}

export function applyGitEvent(
  state: GitRepository,
  { type, payload }: DomainEvent,
): GitRepository {
  const { path, text, id, message } = payload;
  if (
    type === "git.commit.created" &&
    typeof id === "string" &&
    typeof message === "string"
  ) {
    const commit = Object.freeze({ id, message, files: state.index });
    return Object.freeze({
      ...state,
      commits: Object.freeze([...state.commits, commit] as const),
    });
  }
  const target =
    type === "git.worktree.edited"
      ? "workingTree"
      : type === "git.index.updated"
        ? "index"
        : null;
  if (!target || !isLessonPath(path) || typeof text !== "string") return state;
  return Object.freeze({
    ...state,
    [target]: Object.freeze({ ...state[target], [path]: text }),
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
): HandlerOutcome<GitRepository> {
  return {
    status: "failed",
    code: `git.${code}`,
    message,
    nextState: state,
    events: [],
    output: { stdout: "", stderr: "" },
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
    if (staged === undefined && working !== undefined) {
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

function stageFile(state: GitRepository, args: readonly string[]) {
  const [path] = args;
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
      "Tệp này chưa có trong thư mục làm việc.",
    );
  if (text === state.index[path]) return succeed(state);
  return succeed(state, "", {
    type: "git.index.updated",
    payload: { path, text },
  });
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
  if (GIT_LESSON_PATHS.every((path) => files[path] === state.index[path]))
    return fail(
      state,
      "nothing_staged",
      "Index chưa có thay đổi để commit. Dùng git add trước.",
    );
  if (state.commits.length >= HISTORY_LIMIT)
    return fail(
      state,
      "history_limit",
      `Bài học lưu tối đa ${HISTORY_LIMIT} commit. Hãy đặt lại phiên để tiếp tục.`,
    );
  const id = `c${String(state.commits.length + 1).padStart(2, "0")}`;
  return succeed(state, `${id} ${message}\n`, {
    type: "git.commit.created",
    payload: { id, message },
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
  if (command === "log" && args.length === 1 && args[0] === "--oneline")
    return succeed(
      state,
      [...state.commits]
        .reverse()
        .map(({ id, message }) => `${id} ${message}\n`)
        .join(""),
    );
  return fail(
    state,
    "unsupported_command",
    "Bài học hỗ trợ git status --short, git add, git commit -m và git log --oneline.",
  );
};

const registry = createCommandRegistry<GitRepository>([
  { name: "edit", handler: edit },
  { name: "git", handler: git },
]);

export function runGitCommand(
  state: GitRepository,
  commandLine: string,
  context: ExecutionContext,
) {
  return executeCommand({ registry, state, commandLine, context });
}
