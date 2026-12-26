import { readOnlyCommand } from "../../visualization/moment";
import type { Moment } from "../../visualization/tool-module";
import {
  appendPath,
  parentPath,
  type FilesystemState,
} from "./linux-filesystem/filesystem";

export type Lookup = Readonly<{
  /** Where the search starts: the root, or the place of the learner. */
  start: string;
  /** The entry that was found, or the first name that is missing. */
  path: string;
  found: boolean;
}>;

/** Follows a path one name at a time, as the kernel does. */
export function lookUp(state: FilesystemState, operand: string): Lookup {
  const start = operand.startsWith("/") ? "/" : state.cwd;
  let path = start;
  for (const name of operand.split("/").filter(Boolean)) {
    if (name === ".") continue;
    path = name === ".." ? parentPath(path) : appendPath(path, name);
    if (!state.entries[path]) return { start, path, found: false };
  }
  return { start, path, found: true };
}

/** What the last command of this moment looked for, when it changed nothing. */
export function lookedUp(
  moment: Moment<FilesystemState>,
  ...names: readonly string[]
) {
  const [command, ...args] = readOnlyCommand(moment);
  const operand = args.filter((arg) => !arg.startsWith("-")).at(-1);
  return command && operand && names.includes(command)
    ? { ...lookUp(moment.state, operand), command }
    : null;
}
