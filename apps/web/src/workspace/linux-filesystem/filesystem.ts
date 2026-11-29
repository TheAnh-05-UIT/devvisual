type Directory = Readonly<{ kind: "directory"; modifiedAt: string }>;
type FileEntry = Readonly<{
  kind: "file";
  modifiedAt: string;
  content: string;
}>;
export type FilesystemEntry = Directory | FileEntry;
export type FilesystemEntries = Readonly<
  Partial<Record<string, FilesystemEntry>>
>;
export type FilesystemState = Readonly<{
  cwd: string;
  entries: FilesystemEntries;
}>;

const MAX_ENTRIES = 96;
const MAX_DEPTH = 12;
const MAX_PATH_LENGTH = 256;
const MAX_COMPONENTS = 64;
const MAX_NAME_LENGTH = 48;
const START_TIME = "2000-01-01T00:00:00.000Z";

export class FilesystemFault extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const directory = (modifiedAt: string): Directory =>
  Object.freeze({ kind: "directory", modifiedAt });

export const file = (content: string, modifiedAt: string): FileEntry =>
  Object.freeze({ kind: "file", content, modifiedAt });

export function snapshot(
  cwd: string,
  entries: FilesystemEntries,
): FilesystemState {
  return Object.freeze({ cwd, entries: Object.freeze(entries) });
}

export const initialFilesystem = snapshot("/home/learner", {
  "/": directory(START_TIME),
  "/home": directory(START_TIME),
  "/home/learner": directory(START_TIME),
  "/home/learner/projects": directory(START_TIME),
  "/home/learner/.hint": file(
    "Dùng ls -A để thấy tên bắt đầu bằng dấu chấm.\n",
    START_TIME,
  ),
  "/home/learner/README.txt": file(
    "Đây là tệp văn bản trong hệ thống tệp mô phỏng.\n",
    START_TIME,
  ),
  "/tmp": directory(START_TIME),
});

export function parentPath(path: string) {
  return path.slice(0, path.lastIndexOf("/")) || "/";
}

export function baseName(path: string) {
  return path.slice(path.lastIndexOf("/") + 1);
}

export function isWithin(path: string, directoryPath: string) {
  return (
    path === directoryPath ||
    path.startsWith(directoryPath === "/" ? "/" : directoryPath + "/")
  );
}

export function appendPath(parent: string, name: string) {
  return (parent === "/" ? "" : parent) + "/" + name;
}

export function childPaths(entries: FilesystemEntries, path: string) {
  return Object.keys(entries)
    .filter((entryPath) => entryPath !== "/" && parentPath(entryPath) === path)
    .sort();
}

export function checkPathBudget(path: string) {
  if (path.length > MAX_PATH_LENGTH || path.split("/").length - 1 > MAX_DEPTH) {
    throw new FilesystemFault(
      "limit",
      "Đường dẫn vượt giới hạn độ dài hoặc độ sâu của bài học.",
    );
  }
}

export function checkCreationBudget(entries: FilesystemEntries, path: string) {
  if (!entries[path] && Object.keys(entries).length >= MAX_ENTRIES) {
    throw new FilesystemFault(
      "limit",
      "Hệ thống tệp mô phỏng đã đạt giới hạn 96 mục.",
    );
  }
}

export function requireEntry(entries: FilesystemEntries, path: string) {
  const entry = entries[path];
  if (!entry)
    throw new FilesystemFault("not_found", "Không tìm thấy tệp hoặc thư mục.");
  return entry;
}

export function requireDirectory(entries: FilesystemEntries, path: string) {
  if (requireEntry(entries, path).kind !== "directory") {
    throw new FilesystemFault(
      "not_directory",
      "Đường dẫn yêu cầu một thư mục.",
    );
  }
}

export function resolvePath(
  state: FilesystemState,
  operand: string,
  options: {
    missing?: "file" | "directory";
    createParent?: (path: string) => void;
  } = {},
) {
  if (operand.length > MAX_PATH_LENGTH) {
    throw new FilesystemFault("limit", "Đường dẫn vượt giới hạn 256 ký tự.");
  }
  if (!/^[ -~]+$/u.test(operand)) {
    throw new FilesystemFault(
      "invalid_path",
      "Nhập đường dẫn gồm ký tự ASCII in được.",
    );
  }

  const components = operand.split("/").filter(Boolean);
  if (components.length > MAX_COMPONENTS) {
    throw new FilesystemFault("limit", "Đường dẫn có quá nhiều thành phần.");
  }
  let path = operand.startsWith("/") ? "/" : state.cwd;
  const trailingSlash = operand.endsWith("/");
  for (const [index, name] of components.entries()) {
    requireDirectory(state.entries, path);
    if (name === ".") continue;
    if (name === "..") {
      path = parentPath(path);
      continue;
    }
    if (name.length > MAX_NAME_LENGTH) {
      throw new FilesystemFault(
        "limit",
        "Tên tệp hoặc thư mục vượt giới hạn 48 ký tự.",
      );
    }
    path = appendPath(path, name);
    checkPathBudget(path);
    const final = index === components.length - 1;
    if (!final && !state.entries[path] && options.createParent) {
      options.createParent(path);
    }
    if (!final || trailingSlash) {
      if (final && options.missing === "directory" && !state.entries[path])
        continue;
      requireDirectory(state.entries, path);
    } else if (!options.missing) {
      requireEntry(state.entries, path);
    }
  }
  return path;
}
