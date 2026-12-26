import {
  childPaths,
  isWithin,
  type FilesystemEntries,
  type FilesystemState,
} from "./linux-filesystem/filesystem";

const HOME = "/home/learner";

export type Box = Readonly<{
  path: string;
  directory: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
}>;

const PAD = 14;
const GAP = 14;

/** Children sit inside their folder: files first, then the smaller folders. */
function ordered(entries: FilesystemEntries, path: string) {
  const children = childPaths(entries, path);
  const isFile = (item: string) => entries[item]!.kind === "file";
  return [...children.filter(isFile), ...children.filter((i) => !isFile(i))];
}

/** Lays folders inside folders, side by side. */
function layWide(
  entries: FilesystemEntries,
  path: string,
  x: number,
  y: number,
): Box[] {
  if (entries[path]!.kind === "file")
    return [{ path, directory: false, x, y, w: 158, h: 58 }];
  const inside: Box[] = [];
  let left = x + PAD;
  let bottom = y + 44 + 26;
  for (const child of ordered(entries, path)) {
    const boxes = layWide(entries, child, left, y + 44);
    left += boxes[0]!.w + GAP;
    bottom = Math.max(bottom, boxes[0]!.y + boxes[0]!.h);
    inside.push(...boxes);
  }
  const w = Math.max(158, left - GAP + PAD - x);
  return [{ path, directory: true, x, y, w, h: bottom + PAD - y }, ...inside];
}

/** Lays files in pairs and folders under each other. */
function layTall(
  entries: FilesystemEntries,
  path: string,
  x: number,
  y: number,
  w: number,
): Box[] {
  if (entries[path]!.kind === "file")
    return [{ path, directory: false, x, y, w, h: 42 }];
  const inside: Box[] = [];
  const children = ordered(entries, path);
  const files = children.filter((item) => entries[item]!.kind === "file");
  const half = (w - 30) / 2;
  let top = y + 38;
  files.forEach((item, index) => {
    inside.push(
      ...layTall(
        entries,
        item,
        x + 10 + (index % 2) * (half + 10),
        top + Math.floor(index / 2) * 52,
        half,
      ),
    );
  });
  top += Math.ceil(files.length / 2) * 52;
  for (const item of children.slice(files.length)) {
    const boxes = layTall(entries, item, x + 10, top + 6, w - 20);
    inside.push(...boxes);
    top += boxes[0]!.h + 16;
  }
  return [
    { path, directory: true, x, y, w, h: Math.max(top - y, 44) },
    ...inside,
  ];
}

export const layOut = (entries: FilesystemEntries, narrow: boolean) => {
  if (narrow) return layTall(entries, HOME, 8, 66, 374);
  const boxes = layWide(entries, HOME, 0, 0);
  const { w, h } = boxes[0]!;
  // Centre the cabinet in the room beside the other folders.
  const [dx, dy] = [142 + (936 - w) / 2, (332 - h) / 2 + 4];
  return boxes.map((box) => ({ ...box, x: box.x + dx, y: box.y + dy }));
};

export const outside = (entries: FilesystemEntries) =>
  Object.keys(entries)
    .filter((path) => !isWithin(path, HOME))
    .sort();

/** The cabinet of the learner must fit, with few folders around it. */
export function fitsCabinet({ entries }: FilesystemState) {
  if (entries[HOME]?.kind !== "directory" || outside(entries).length > 3)
    return false;
  const wide = layWide(entries, HOME, 0, 0)[0]!;
  return (
    wide.w <= 936 &&
    wide.h <= 310 &&
    layTall(entries, HOME, 8, 66, 374)[0]!.h <= 386
  );
}
