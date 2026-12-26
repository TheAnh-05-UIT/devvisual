import {
  childPaths,
  type FilesystemEntries,
  type FilesystemState,
} from "./linux-filesystem/filesystem";

export const depthOf = (path: string) =>
  path === "/" ? 0 : path.split("/").length - 1;

function leavesOf(entries: FilesystemEntries) {
  return Object.keys(entries).filter(
    (path) => !childPaths(entries, path).length,
  ).length;
}

/** The tree must keep its names readable. One more leaf may be a hole. */
export const fitsTree = ({ entries }: FilesystemState) =>
  leavesOf(entries) <= 5 &&
  Object.keys(entries).length <= 9 &&
  Object.keys(entries).every((path) => depthOf(path) <= 4);
