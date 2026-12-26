import {
  createCommandRegistry,
  executeCommand,
  type CommandHandler,
  type DomainEvent,
  type ExecutionContext,
  type HandlerOutcome,
} from "@devvisual/simulation-core";
import {
  appendPath,
  baseName,
  checkCreationBudget,
  checkPathBudget,
  childPaths,
  directory,
  file,
  FilesystemFault,
  isWithin,
  requireDirectory,
  requireEntry,
  resolvePath,
  snapshot,
  type FilesystemState,
} from "./filesystem";

export function applyFilesystemEvent(
  state: FilesystemState,
  { type, payload }: DomainEvent,
): FilesystemState {
  const { path, from, modifiedAt } = payload;
  if (typeof path !== "string") return state;
  if (type === "filesystem.cwd.changed") return snapshot(path, state.entries);

  const entries = { ...state.entries };
  switch (type) {
    case "filesystem.directory.created":
    case "filesystem.file.created":
      if (typeof modifiedAt !== "string") return state;
      entries[path] =
        type === "filesystem.directory.created"
          ? directory(modifiedAt)
          : file("", modifiedAt);
      break;
    case "filesystem.entry.touched": {
      const previous = entries[path];
      if (!previous || typeof modifiedAt !== "string") return state;
      entries[path] = Object.freeze({ ...previous, modifiedAt });
      break;
    }
    case "filesystem.file.copied": {
      if (typeof from !== "string" || typeof modifiedAt !== "string")
        return state;
      const source = entries[from];
      if (source?.kind !== "file") return state;
      entries[path] = file(source.content, modifiedAt);
      break;
    }
    case "filesystem.entry.moved": {
      if (typeof from !== "string") return state;
      for (const [source, entry] of Object.entries(state.entries)) {
        if (isWithin(source, from)) {
          delete entries[source];
          entries[path + source.slice(from.length)] = entry;
        }
      }
      const cwd = isWithin(state.cwd, from)
        ? path + state.cwd.slice(from.length)
        : state.cwd;
      return snapshot(cwd, entries);
    }
    case "filesystem.entry.removed":
      delete entries[path];
      break;
    default:
      return state;
  }
  return snapshot(state.cwd, entries);
}

function outcome(
  state: FilesystemState,
  stdout = "",
  events: readonly DomainEvent[] = [],
): HandlerOutcome<FilesystemState> {
  return {
    status: "succeeded",
    nextState: events.reduce(applyFilesystemEvent, state),
    events,
    output: { stdout, stderr: "" },
  };
}

type Operation = (
  state: FilesystemState,
  operands: readonly string[],
  option: boolean,
  modifiedAt: string,
) => HandlerOutcome<FilesystemState>;

function command(
  min: number,
  max: number,
  usage: string,
  operation: Operation,
  supportedOption?: string,
): CommandHandler<FilesystemState> {
  return ({ args, state, context }) => {
    try {
      const operands: string[] = [];
      let option = false;
      let literal = false;
      for (const arg of args) {
        if (!literal && !operands.length && arg === "--") {
          literal = true;
        } else if (!literal && arg.startsWith("-")) {
          if (operands.length || arg !== supportedOption) {
            throw new FilesystemFault("unsupported_option", usage);
          }
          option = true;
        } else {
          operands.push(arg);
        }
      }
      if (operands.length < min || operands.length > max) {
        throw new FilesystemFault("invalid_arguments", usage);
      }
      return operation(state, operands, option, context.occurredAt);
    } catch (error) {
      if (!(error instanceof FilesystemFault)) throw error;
      return {
        status: "failed",
        nextState: state,
        code: `filesystem.${error.code}`,
        message: error.message,
        events: [],
        output: { stdout: "", stderr: "" },
      };
    }
  };
}

function ensureFile(state: FilesystemState, path: string) {
  const entry = requireEntry(state.entries, path);
  if (entry.kind !== "file") {
    throw new FilesystemFault(
      "is_directory",
      "Lệnh này chỉ áp dụng cho tệp thường.",
    );
  }
  return entry;
}

function denyStreamOperand(operand: string) {
  if (operand === "-") {
    throw new FilesystemFault(
      "unsupported_argument",
      "Dùng ./- để thao tác với tệp tên dấu gạch ngang.",
    );
  }
  return operand;
}

function makeDirectory(
  state: FilesystemState,
  target: string,
  parents: boolean,
  modifiedAt: string,
) {
  const entries = { ...state.entries };
  const events: DomainEvent[] = [];
  function create(path: string) {
    if (events.length === 12) {
      throw new FilesystemFault(
        "limit",
        "Một lệnh chỉ có thể tạo tối đa 12 thư mục.",
      );
    }
    checkCreationBudget(entries, path);
    entries[path] = directory(modifiedAt);
    events.push({
      type: "filesystem.directory.created",
      payload: { path, modifiedAt },
    });
  }
  const path = resolvePath({ ...state, entries }, target, {
    missing: "directory",
    ...(parents ? { createParent: create } : {}),
  });
  if (!entries[path]) {
    create(path);
  } else if (parents) {
    requireDirectory(entries, path);
  } else {
    throw new FilesystemFault("already_exists", "Tên này đã tồn tại.");
  }
  return outcome(state, "", events);
}

function requireNamedMutationTarget(operand: string) {
  const name = baseName(operand.replace(/\/+$/u, ""));
  if (name === "." || name === "..") {
    throw new FilesystemFault(
      "invalid_path",
      "Hãy chỉ định tên thư mục thay cho dấu chấm ở cuối đường dẫn.",
    );
  }
}

function transfer(
  state: FilesystemState,
  source: string,
  target: string,
  mode: "copy" | "move",
  modifiedAt: string,
) {
  if (mode === "move") requireNamedMutationTarget(source);
  const from = resolvePath(state, source);
  const entry = requireEntry(state.entries, from);
  if (mode === "copy") ensureFile(state, from);
  if (from === "/") {
    throw new FilesystemFault(
      "protected_directory",
      "Không thể di chuyển thư mục gốc.",
    );
  }
  const destination = resolvePath(state, target, {
    missing:
      mode === "move" && entry.kind === "directory" ? "directory" : "file",
  });
  const path =
    state.entries[destination]?.kind === "directory"
      ? appendPath(destination, baseName(from))
      : destination;
  checkPathBudget(path);
  if (from === path) {
    throw new FilesystemFault(
      "same_entry",
      "Nguồn và đích trỏ tới cùng một mục.",
    );
  }
  if (mode === "move" && isWithin(path, from)) {
    throw new FilesystemFault(
      "invalid_move",
      "Không thể đưa thư mục vào bên trong chính nó.",
    );
  }
  const existing = state.entries[path];
  if (existing && (existing.kind !== "file" || entry.kind !== "file")) {
    throw new FilesystemFault(
      "destination_exists",
      "Bài học không hỗ trợ thay thế thư mục.",
    );
  }
  if (mode === "copy") {
    checkCreationBudget(state.entries, path);
    return outcome(state, "", [
      { type: "filesystem.file.copied", payload: { from, path, modifiedAt } },
    ]);
  }
  for (const entryPath of Object.keys(state.entries)) {
    if (isWithin(entryPath, from))
      checkPathBudget(path + entryPath.slice(from.length));
  }
  return outcome(state, "", [
    { type: "filesystem.entry.moved", payload: { from, path } },
  ]);
}

function remove(
  state: FilesystemState,
  operand: string,
  kind: "file" | "directory",
) {
  if (kind === "directory") requireNamedMutationTarget(operand);
  const path = resolvePath(state, operand);
  if (kind === "directory") {
    requireDirectory(state.entries, path);
    if (isWithin(state.cwd, path)) {
      throw new FilesystemFault(
        "protected_directory",
        "Không thể xóa thư mục hiện tại hoặc thư mục cha của nó.",
      );
    }
    if (childPaths(state.entries, path).length) {
      throw new FilesystemFault(
        "not_empty",
        "Thư mục không rỗng. Hãy kiểm tra nội dung trước.",
      );
    }
  } else {
    ensureFile(state, path);
  }
  return outcome(state, "", [
    { type: "filesystem.entry.removed", payload: { path, kind } },
  ]);
}

const REASONS: Readonly<Record<string, string>> = {
  not_found: "No such file or directory",
  not_directory: "Not a directory",
  is_directory: "Is a directory",
  already_exists: "File exists",
  not_empty: "Directory not empty",
};

/** The line the GNU tools and bash print for the same mistake. */
function realError(
  state: FilesystemState,
  name: string,
  args: readonly string[],
  code: string,
) {
  const reason = REASONS[code];
  const operands = args.filter((arg) => !arg.startsWith("-"));
  const [first = "", second = ""] = operands;
  if (!reason) return null;
  if (name === "cat") return `cat: ${first}: ${reason}`;
  if (name === "cd") return `bash: cd: ${first}: ${reason}`;
  if (name === "cp" || name === "mv") {
    if (code === "is_directory")
      return `cp: -r not specified; omitting directory '${first}'`;
    try {
      requireEntry(state.entries, resolvePath(state, first));
    } catch {
      return `${name}: cannot stat '${first}': ${reason}`;
    }
    return name === "cp"
      ? `cp: cannot create regular file '${second}': ${reason}`
      : `mv: cannot move '${first}' to '${second}': ${reason}`;
  }
  const verb = {
    ls: "cannot access",
    mkdir: "cannot create directory",
    rmdir: "failed to remove",
    rm: "cannot remove",
    touch: "cannot touch",
  }[name];
  return verb ? `${name}: ${verb} '${first}': ${reason}` : null;
}

const commands: readonly {
  name: string;
  handler: CommandHandler<FilesystemState>;
}[] = [
  {
    name: "pwd",
    handler: command(0, 0, "Nhập pwd để xem thư mục hiện tại.", (state) =>
      outcome(state, state.cwd + "\n"),
    ),
  },
  {
    name: "ls",
    handler: command(
      0,
      1,
      "Dùng ls [-A] [đường-dẫn].",
      (state, [operand], all) => {
        const path = resolvePath(state, operand ?? ".");
        if (requireEntry(state.entries, path).kind === "file")
          return outcome(state, (operand ?? path) + "\n");
        const names = childPaths(state.entries, path)
          .map(baseName)
          .filter((name) => all || !name.startsWith("."));
        return outcome(state, names.length ? names.join("\n") + "\n" : "");
      },
      "-A",
    ),
  },
  {
    name: "cd",
    handler: command(
      1,
      1,
      "Dùng cd kèm một đường dẫn thư mục.",
      (state, [operand]) => {
        const path = resolvePath(state, operand!);
        requireDirectory(state.entries, path);
        return outcome(
          state,
          "",
          path === state.cwd
            ? []
            : [{ type: "filesystem.cwd.changed", payload: { path } }],
        );
      },
    ),
  },
  {
    name: "mkdir",
    handler: command(
      1,
      1,
      "Dùng mkdir [-p] kèm một đường dẫn.",
      (state, [operand], parents, modifiedAt) =>
        makeDirectory(state, operand!, parents, modifiedAt),
      "-p",
    ),
  },
  {
    name: "touch",
    handler: command(
      1,
      1,
      "Dùng touch kèm một đường dẫn.",
      (state, [operand], _, modifiedAt) => {
        const path = resolvePath(state, denyStreamOperand(operand!), {
          missing: "file",
        });
        checkCreationBudget(state.entries, path);
        return outcome(state, "", [
          {
            type: state.entries[path]
              ? "filesystem.entry.touched"
              : "filesystem.file.created",
            payload: { path, modifiedAt },
          },
        ]);
      },
    ),
  },
  {
    name: "cat",
    handler: command(
      1,
      1,
      "Dùng cat kèm một đường dẫn tệp.",
      (state, [operand]) =>
        outcome(
          state,
          ensureFile(state, resolvePath(state, denyStreamOperand(operand!)))
            .content,
        ),
    ),
  },
  {
    name: "cp",
    handler: command(
      2,
      2,
      "Dùng cp với đường dẫn nguồn và đích.",
      (state, [source, target], _, modifiedAt) =>
        transfer(state, source!, target!, "copy", modifiedAt),
    ),
  },
  {
    name: "mv",
    handler: command(
      2,
      2,
      "Dùng mv với đường dẫn nguồn và đích.",
      (state, [source, target], _, modifiedAt) =>
        transfer(state, source!, target!, "move", modifiedAt),
    ),
  },
  {
    name: "rm",
    handler: command(1, 1, "Dùng rm với một tệp thường.", (state, [operand]) =>
      remove(state, operand!, "file"),
    ),
  },
  {
    name: "rmdir",
    handler: command(
      1,
      1,
      "Dùng rmdir với một thư mục rỗng.",
      (state, [operand]) => remove(state, operand!, "directory"),
    ),
  },
];

const registry = createCommandRegistry<FilesystemState>(
  commands.map(({ name, handler }) => ({
    name,
    handler: (input) => {
      const result = handler(input);
      if (result.status !== "failed") return result;
      const real = realError(
        input.state,
        name,
        input.args,
        result.code.replace("filesystem.", ""),
      );
      return real
        ? { ...result, message: `${real}. ${result.message}` }
        : result;
    },
  })),
);

export function runFilesystemCommand(
  state: FilesystemState,
  commandLine: string,
  context: ExecutionContext,
) {
  return executeCommand({ registry, state, commandLine, context });
}
