import {
  Folder,
  Mover,
  Person,
  Pill,
  Pipe,
  Slot,
  Spot,
  Strip,
  Words,
} from "../../visualization/picture-kit";
import { fitText, type Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { treeRoute } from "./filesystem-scene";
import {
  baseName,
  parentPath,
  type FilesystemState,
} from "./linux-filesystem/filesystem";
import { depthOf } from "./tree-size";
import { lookedUp } from "./read-target";

type Place = Readonly<{ path: string; depth: number; x: number; y: number }>;

/** Someone stands in a tree of folders. A search starts where they stand. */
export function PathsPicture({
  moment,
  narrow,
}: PictureProps<FilesystemState>) {
  const { state, before, event } = moment;
  const search = lookedUp(moment, "cat", "cd", "ls");
  const hole = search && !search.found ? search.path : null;
  const all: Record<string, "directory" | "file" | "hole"> = {};
  for (const [path, entry] of Object.entries(state.entries))
    if (entry) all[path] = entry.kind;
  if (hole) all[hole] = "hole";
  const childrenOf = (path: string) =>
    Object.keys(all)
      .filter((item) => item !== "/" && parentPath(item) === path)
      .sort();

  const places = new Map<string, Place>();
  const leaves = Object.keys(all).filter((path) => !childrenOf(path).length);
  const rowHeight = narrow
    ? Math.min(54, 446 / Object.keys(all).length)
    : Math.min(82, 326 / leaves.length);
  const [w, h] = narrow ? [172, rowHeight - 14] : [172, rowHeight - 22];
  let row = 0;
  const visit = (path: string): number => {
    const depth = depthOf(path);
    const own = narrow ? row++ : 0;
    const rows = childrenOf(path).map(visit);
    const line = narrow
      ? own
      : rows.length
        ? (rows[0]! + rows.at(-1)!) / 2
        : row++;
    places.set(path, {
      path,
      depth,
      x: narrow ? 8 + depth * 42 : 22 + depth * 218,
      y: (line + 0.5) * rowHeight + (narrow ? 4 : 5),
    });
    return line;
  };
  visit("/");

  const at = (path: string) => places.get(path)!;
  const edge = (child: string): Point[] => {
    const from = at(parentPath(child));
    const to = at(child);
    return narrow
      ? [
          [from.x + 20, from.y + h / 2],
          [from.x + 20, to.y],
          [to.x, to.y],
        ]
      : [
          [from.x + w, from.y],
          [from.x + w + 23, from.y],
          [from.x + w + 23, to.y],
          [to.x, to.y],
        ];
  };
  /** Points along the branches between two places. */
  const walk = (from: string, to: string): Point[] => {
    const route = treeRoute(from, to).filter((path) => places.has(path));
    return route.slice(1).flatMap((path, index) => {
      const last = route[index]!;
      return parentPath(path) === last && path !== "/"
        ? edge(path)
        : [...edge(last)].reverse();
    });
  };
  const personAt = (path: string): Point => {
    const { x, y } = at(path);
    return narrow ? [x + w + 24, y] : [x + w - 24, y - h / 2 - 9];
  };
  const trail = search ? walk(search.start, search.path) : [];
  const moved = event?.type === "filesystem.cwd.changed";
  const target = search ? at(search.path) : null;
  return (
    <>
      {[...places.keys()]
        .filter((path) => path !== "/")
        .map((path) => (
          <Pipe
            key={path}
            points={edge(path)}
            state={path === hole ? "cut" : "idle"}
          />
        ))}
      {trail.length > 1 && <Pipe points={trail} />}
      {[...places.values()].map(({ path, x, y }) => {
        const name = baseName(path) || "/";
        const kind = all[path];
        if (kind === "hole")
          return <Slot key={path} x={x + w / 2} y={y} w={w} h={h} missing />;
        return (
          <Spot key={path} id={path}>
            {kind === "directory" ? (
              <Folder
                x={x}
                y={y - h / 2 + 4}
                w={w}
                h={h - 4}
                here={state.cwd === path}
              >
                <Words
                  x={x + 14}
                  y={y + 8}
                  size={narrow ? 17 : 19}
                  weight={700}
                >
                  {fitText(name, 19, w - 24)}
                </Words>
              </Folder>
            ) : (
              <g transform={`translate(${x} ${y})`}>
                <Strip
                  w={w}
                  h={h - 4}
                  text={fitText(name, 18, w - 20)}
                  size={narrow ? 16 : 18}
                />
              </g>
            )}
          </Spot>
        );
      })}
      <Mover
        at={personAt(state.cwd)}
        via={moved && places.has(before.cwd) ? walk(before.cwd, state.cwd) : []}
      >
        <Person />
      </Mover>
      {search && target && (
        <Mover
          key={`${search.start}-${search.path}-${search.found}`}
          at={[
            narrow ? 386 : target.x + 14,
            target.y + (narrow ? -14 : h / 2 - 12),
          ]}
          from={
            search.start === "/"
              ? [at("/").x + w, at("/").y]
              : personAt(state.cwd)
          }
          via={trail}
        >
          <Pill
            x={0}
            y={0}
            text={
              hole
                ? narrow
                  ? "không có"
                  : "không có ở đây"
                : search.command === "cat"
                  ? "đọc được"
                  : "thấy"
            }
            tone={hole ? "bad" : "good"}
            anchor={narrow ? "end" : "start"}
          />
        </Mover>
      )}
    </>
  );
}
