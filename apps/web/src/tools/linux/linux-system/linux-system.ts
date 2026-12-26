import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
  type HandlerOutcome,
} from "@devvisual/simulation-core";
import {
  baseName,
  file,
  FilesystemFault,
  initialFilesystem,
  resolvePath,
  snapshot,
} from "../linux-filesystem/filesystem";

type PermissionFile = Readonly<{
  owner: string;
  group: string;
  mode: number;
  content: string;
}>;
type LessonProcess = Readonly<{
  pid: number;
  command: string;
  owner: string;
  phase: "R" | "S";
  stopped: boolean;
  pendingTermination: boolean;
}>;
export type LinuxSystem = Readonly<{
  files: Readonly<Partial<Record<string, PermissionFile>>>;
  processes: readonly LessonProcess[];
}>;

const USER = "learner";
const GROUP = "learners";
const FIXTURE_FILES = {
  "/home/learner/private.txt": Object.freeze({
    owner: USER,
    group: GROUP,
    mode: 0o600,
    content: "Tệp của người học.\n",
  }),
  "/home/learner/shared.txt": Object.freeze({
    owner: "mentor",
    group: GROUP,
    mode: 0o040,
    content: "Tệp dùng chung trong nhóm.\n",
  }),
  "/home/learner/public.txt": Object.freeze({
    owner: "root",
    group: "root",
    mode: 0o004,
    content: "Tệp công khai.\n",
  }),
  "/home/learner/group-denied.txt": Object.freeze({
    owner: "mentor",
    group: GROUP,
    mode: 0o404,
    content: "Tệp không cho nhóm learners đọc.\n",
  }),
  "/home/learner/other-denied.txt": Object.freeze({
    owner: "root",
    group: "root",
    mode: 0o440,
    content: "Tệp chỉ cho chủ sở hữu và nhóm root đọc.\n",
  }),
};
const FILE_PATHS = snapshot(initialFilesystem.cwd, {
  ...Object.fromEntries(
    Object.entries(initialFilesystem.entries).filter(
      ([, entry]) => entry?.kind === "directory",
    ),
  ),
  ...Object.fromEntries(
    Object.keys(FIXTURE_FILES).map((path) => [
      path,
      file("", "2000-01-01T00:00:00.000Z"),
    ]),
  ),
});

function process(
  pid: number,
  command: string,
  owner: string,
  phase: LessonProcess["phase"],
): LessonProcess {
  return Object.freeze({
    pid,
    command,
    owner,
    phase,
    stopped: false,
    pendingTermination: false,
  });
}

export const initialLinuxSystem: LinuxSystem = Object.freeze({
  files: Object.freeze(FIXTURE_FILES),
  processes: Object.freeze([
    process(1, "session-init", "root", "S"),
    process(101, "lesson-worker", USER, "R"),
    process(102, "lesson-timer", USER, "S"),
  ]),
});

export function permissionRows(state: LinuxSystem) {
  return Object.entries(state.files).flatMap(([path, entry]) =>
    entry
      ? [
          {
            path,
            name: baseName(path),
            owner: entry.owner,
            group: entry.group,
            mode: entry.mode.toString(8).padStart(3, "0"),
          },
        ]
      : [],
  );
}

export function processStatus(entry: LessonProcess) {
  return entry.stopped ? "T" : entry.phase;
}

export function applySystemEvent(
  state: LinuxSystem,
  { type, payload }: DomainEvent,
): LinuxSystem {
  const { path, mode, pid } = payload;
  if (
    type === "linux.mode.changed" &&
    typeof path === "string" &&
    typeof mode === "number"
  ) {
    const entry = state.files[path];
    if (!entry) return state;
    return Object.freeze({
      ...state,
      files: Object.freeze({
        ...state.files,
        [path]: Object.freeze({ ...entry, mode }),
      }),
    });
  }
  if (typeof pid !== "number") return state;
  if (type === "linux.process.exited") {
    return Object.freeze({
      ...state,
      processes: Object.freeze(
        state.processes.filter((entry) => entry.pid !== pid),
      ),
    });
  }
  const changes =
    type === "linux.process.stopped"
      ? { stopped: true }
      : type === "linux.process.continued"
        ? { stopped: false }
        : type === "linux.process.pending"
          ? { pendingTermination: true }
          : null;
  if (!changes) return state;
  return Object.freeze({
    ...state,
    processes: Object.freeze(
      state.processes.map((entry) =>
        entry.pid === pid ? Object.freeze({ ...entry, ...changes }) : entry,
      ),
    ),
  });
}

function succeeded(
  state: LinuxSystem,
  stdout = "",
  events: readonly DomainEvent[] = [],
): HandlerOutcome<LinuxSystem> {
  return {
    status: "succeeded",
    nextState: events.reduce(applySystemEvent, state),
    events,
    output: { stdout, stderr: "" },
  };
}

function failed(
  state: LinuxSystem,
  code: string,
  message: string,
): HandlerOutcome<LinuxSystem> {
  return {
    status: "failed",
    nextState: state,
    code: `linux.${code}`,
    message,
    events: [],
    output: { stdout: "", stderr: "" },
  };
}

function withFile(
  state: LinuxSystem,
  operand: string,
  apply: (path: string, entry: PermissionFile) => HandlerOutcome<LinuxSystem>,
) {
  try {
    const path = resolvePath(FILE_PATHS, operand);
    const entry = state.files[path];
    if (!entry)
      return failed(
        state,
        "not_file",
        "Hãy chọn một tệp thường trong bài học.",
      );
    return apply(path, entry);
  } catch (error) {
    if (!(error instanceof FilesystemFault)) throw error;
    return failed(state, error.code, error.message);
  }
}

const cat: CommandHandler<LinuxSystem> = ({
  args: [operand, ...rest],
  state,
}) => {
  if (!operand || rest.length)
    return failed(
      state,
      "invalid_arguments",
      "Dùng cat với một tên tệp trong bài học.",
    );
  return withFile(state, operand, (_, entry) => {
    const shift = entry.owner === USER ? 6 : entry.group === GROUP ? 3 : 0;
    if (!(entry.mode & (4 << shift))) {
      return failed(
        state,
        "permission_denied",
        `cat: ${operand}: Permission denied. Không có quyền đọc tệp trong nhóm quyền được chọn.`,
      );
    }
    return succeeded(state, entry.content);
  });
};

const chmod: CommandHandler<LinuxSystem> = ({
  args: [modeText, operand, ...rest],
  state,
}) => {
  if (!modeText || !/^[0-7]{3}$/u.test(modeText) || !operand || rest.length) {
    return failed(
      state,
      "invalid_arguments",
      "Dùng chmod với ba chữ số bát phân và một tên tệp.",
    );
  }
  return withFile(state, operand, (path, entry) => {
    if (entry.owner !== USER)
      return failed(
        state,
        "permission_denied",
        `chmod: changing permissions of '${operand}': Operation not permitted. Chỉ chủ sở hữu hoặc root mới đổi được quyền.`,
      );
    const mode = Number.parseInt(modeText, 8);
    return succeeded(
      state,
      "",
      entry.mode === mode
        ? []
        : [{ type: "linux.mode.changed", payload: { path, mode } }],
    );
  });
};

const ps: CommandHandler<LinuxSystem> = ({ args, state }) =>
  args.length === 1 && args[0] === "-e"
    ? succeeded(
        state,
        "PID S CMD\n" +
          state.processes
            .map(
              (entry) =>
                `${entry.pid} ${processStatus(entry)} ${entry.command}\n`,
            )
            .join(""),
      )
    : failed(
        state,
        "invalid_arguments",
        "Dùng ps -e để liệt kê các tiến trình trong bài học.",
      );

const kill: CommandHandler<LinuxSystem> = ({ args, state }) => {
  const [first, second] = args;
  const signal = args.length === 1 ? "-TERM" : first;
  const operand = args.length === 1 ? first : second;
  if (
    args.length > 2 ||
    !operand ||
    !/^[1-9]\d{0,8}$/u.test(operand) ||
    (signal !== "-TERM" &&
      signal !== "-KILL" &&
      signal !== "-STOP" &&
      signal !== "-CONT")
  ) {
    return failed(
      state,
      "invalid_arguments",
      "Dùng kill [-TERM|-KILL|-STOP|-CONT] với một PID dương trong bài học.",
    );
  }
  const pid = Number(operand);
  const target = state.processes.find((entry) => entry.pid === pid);
  if (!target)
    return failed(
      state,
      "not_found",
      `bash: kill: (${pid}) - No such process. Không tìm thấy tiến trình trong bài học.`,
    );
  if (target.owner !== USER)
    return failed(
      state,
      "permission_denied",
      `bash: kill: (${pid}) - Operation not permitted. Không có quyền gửi tín hiệu tới tiến trình này.`,
    );
  const event = (name: string): DomainEvent => ({
    type: `linux.process.${name}`,
    payload: { pid },
  });
  if (signal === "-STOP")
    return succeeded(state, "", target.stopped ? [] : [event("stopped")]);
  // The kernel ends the process itself, so KILL never waits in the queue.
  if (signal === "-KILL")
    return succeeded(state, "", [
      { type: "linux.process.exited", payload: { pid, signal: "KILL" } },
    ]);
  if (signal === "-TERM") {
    return succeeded(
      state,
      "",
      target.stopped
        ? target.pendingTermination
          ? []
          : [event("pending")]
        : [event("exited")],
    );
  }
  if (!target.stopped) return succeeded(state);
  return succeeded(
    state,
    "",
    target.pendingTermination
      ? [event("continued"), event("exited")]
      : [event("continued")],
  );
};

const registry = createCommandRegistry<LinuxSystem>([
  { name: "cat", handler: cat },
  { name: "chmod", handler: chmod },
  { name: "ps", handler: ps },
  { name: "kill", handler: kill },
]);

export function runSystemCommand(
  state: LinuxSystem,
  commandLine: string,
  context: ExecutionContext,
) {
  return executeCommand({ registry, state, commandLine, context });
}
