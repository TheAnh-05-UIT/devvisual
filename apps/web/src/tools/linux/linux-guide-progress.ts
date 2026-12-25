import {
  parseCommand,
  type CommandExecutionResult,
} from "@devvisual/simulation-core";
import type { LinuxGuide } from "../../learning/linux-guide";
import {
  initialFilesystem,
  type FilesystemState,
} from "./linux-filesystem/filesystem";
import type { LinuxSystem } from "./linux-system/linux-system";

const HOME = "/home/learner";
const PROJECTS = HOME + "/projects";
const DAY = HOME + "/work/day";
const COPY = DAY + "/note.txt";
const README = HOME + "/README.txt";
const PRIVATE = HOME + "/private.txt";

function matchesCommand(input: string, example: string) {
  const parsed = parseCommand(input);
  const expected = parseCommand(example);
  return (
    parsed.ok &&
    expected.ok &&
    parsed.command.name === expected.command.name &&
    parsed.command.args.length === expected.command.args.length &&
    parsed.command.args.every(
      (arg, index) => arg === expected.command.args[index],
    )
  );
}

function meetsExpectation(
  check: LinuxGuide["steps"][number]["check"],
  result: CommandExecutionResult<FilesystemState | LinuxSystem>,
  before: FilesystemState | LinuxSystem,
) {
  const state = result.nextState;
  const filesystem = "entries" in state ? state : undefined;
  const system = "processes" in state ? state : undefined;
  const mode = system?.files[PRIVATE]?.mode;
  const worker = system?.processes.find(({ pid }) => pid === 101);
  const pathEvent = (type: string, path: string, kind?: "file" | "directory") =>
    result.events.some(
      (event) =>
        event.type === type &&
        event.payload.path === path &&
        (kind === undefined || event.payload.kind === kind),
    );
  const workerEvent = (type: string) =>
    result.events.find(
      (event) => event.type === type && event.payload.pid === 101,
    );
  if (result.status === "failed") {
    switch (check) {
      case "file-is-not-directory":
        return (
          result.error.code === "filesystem.not_directory" &&
          filesystem?.cwd === HOME &&
          filesystem.entries[README]?.kind === "file"
        );
      case "nonempty-directory-refused":
        return (
          result.error.code === "filesystem.not_empty" &&
          filesystem?.cwd === HOME &&
          filesystem?.entries[DAY]?.kind === "directory" &&
          filesystem.entries[COPY]?.kind === "file"
        );
      case "owner-read-denied":
        return (
          result.error.code === "linux.permission_denied" && mode === 0o044
        );
      case "privileged-signal-refused":
        return (
          result.error.code === "linux.permission_denied" &&
          system?.processes.some(
            ({ pid, owner }) => pid === 1 && owner === "root",
          ) &&
          Boolean(worker)
        );
      default:
        return false;
    }
  }

  switch (check) {
    case "home-reported":
      return filesystem?.cwd === HOME;
    case "enter-projects":
      return (
        filesystem?.cwd === PROJECTS &&
        pathEvent("filesystem.cwd.changed", PROJECTS)
      );
    case "parent-returned":
      return (
        "cwd" in before &&
        before.cwd === PROJECTS &&
        filesystem?.cwd === HOME &&
        pathEvent("filesystem.cwd.changed", HOME)
      );
    case "directory-created":
      return (
        filesystem?.entries[DAY]?.kind === "directory" &&
        pathEvent("filesystem.directory.created", DAY)
      );
    case "file-copied":
      return (
        filesystem?.entries[COPY]?.kind === "file" &&
        result.events.some(
          ({ type, payload }) =>
            type === "filesystem.file.copied" &&
            payload.path === COPY &&
            payload.from === README,
        )
      );
    case "copied-file-removed":
      return (
        filesystem !== undefined &&
        !filesystem.entries[COPY] &&
        pathEvent("filesystem.entry.removed", COPY, "file")
      );
    case "empty-directory-removed": {
      const original = initialFilesystem.entries[README];
      const current = filesystem?.entries[README];
      return (
        filesystem !== undefined &&
        !filesystem.entries[DAY] &&
        original?.kind === "file" &&
        current?.kind === "file" &&
        current.content === original.content &&
        pathEvent("filesystem.entry.removed", DAY, "directory")
      );
    }
    case "owner-read-cleared":
      return mode === 0o044 && pathEvent("linux.mode.changed", PRIVATE);
    case "owner-read-restored":
      return mode === 0o600 && pathEvent("linux.mode.changed", PRIVATE);
    case "owner-read-confirmed":
      return mode === 0o600;
    case "processes-listed":
      return Boolean(worker) && system?.processes.some(({ pid }) => pid === 1);
    case "worker-stopped":
      return worker?.stopped && Boolean(workerEvent("linux.process.stopped"));
    case "termination-pending":
      return (
        worker?.stopped &&
        worker.pendingTermination &&
        Boolean(workerEvent("linux.process.pending"))
      );
    case "worker-continued-and-exited": {
      const continued = workerEvent("linux.process.continued");
      const exited = workerEvent("linux.process.exited");
      return (
        system !== undefined &&
        !worker &&
        continued !== undefined &&
        exited !== undefined &&
        continued.sequence < exited.sequence
      );
    }
    default:
      return false;
  }
}

export function advanceLinuxGuide(
  guide: LinuxGuide,
  completed: number,
  command: string,
  result: CommandExecutionResult<FilesystemState | LinuxSystem>,
  before: FilesystemState | LinuxSystem,
): number {
  const step = guide.steps[completed];
  if (!step) return completed;
  const needsCommand =
    result.status === "failed" ||
    step.check === "home-reported" ||
    step.check === "enter-projects" ||
    step.check === "parent-returned" ||
    step.check === "owner-read-confirmed" ||
    step.check === "processes-listed";
  if (needsCommand && !matchesCommand(command, step.command)) return completed;
  return meetsExpectation(step.check, result, before)
    ? completed + 1
    : completed;
}
