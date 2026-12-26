import {
  Folder,
  Mover,
  Person,
  Pill,
  Spot,
  Strip,
  Words,
} from "../../visualization/picture-kit";
import { fitText, type Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { baseName, type FilesystemState } from "./linux-filesystem/filesystem";
import { fitsCabinet, layOut, outside, type Box } from "./cabinet-layout";
import { lookedUp } from "./read-target";

/** A cabinet with drawers in drawers. What is removed leaves a red hole. */
export function FilesPicture({
  moment,
  narrow,
}: PictureProps<FilesystemState>) {
  const { state, before, event } = moment;
  const all = event ? { ...before.entries, ...state.entries } : state.entries;
  const union = { cwd: state.cwd, entries: all };
  const entries = fitsCabinet(union) ? all : state.entries;
  const boxes = layOut(entries, narrow);
  const source = event?.payload.from;
  const target = event?.payload.path;
  const refused =
    moment.run?.result.status === "failed"
      ? lookedUp(moment, "rmdir", "rm")
      : null;
  const read =
    moment.run?.result.status === "succeeded" ? lookedUp(moment, "cat") : null;
  const middle = ({ x, y, h }: Box): Point => [x, y + h / 2];
  const chip = (index: number): Point =>
    narrow ? [8 + index * 128, 14] : [16, 66 + index * 74];
  return (
    <>
      {outside(entries).map((path, index) => {
        const [x, y] = chip(index);
        return (
          <Spot key={path} id={path}>
            <Folder
              x={x}
              y={y}
              w={narrow ? 118 : 104}
              h={narrow ? 34 : 46}
              here={state.cwd === path}
            >
              <Words x={x + 12} y={y + (narrow ? 23 : 30)} weight={600}>
                {fitText(baseName(path) || "/", 16, 88)}
              </Words>
            </Folder>
          </Spot>
        );
      })}
      {boxes.map((box) => {
        const { path, directory, x, y, w, h } = box;
        const name = baseName(path);
        if (!state.entries[path])
          return (
            <rect
              key={path}
              x={x}
              y={y}
              width={w}
              height={h}
              rx={7}
              className="pic-slot"
              data-missing
            />
          );
        const stuck = refused?.found && refused.path === path;
        if (directory)
          return (
            <Spot key={path} id={path}>
              <Folder
                x={x}
                y={y}
                w={w}
                h={h}
                here={state.cwd === path}
                bad={Boolean(stuck)}
              >
                <Words
                  x={x + 14}
                  y={y + (narrow ? 26 : 30)}
                  size={narrow ? 17 : 20}
                  weight={700}
                >
                  {fitText(name, 20, w - 24)}
                </Words>
                {stuck && (
                  <Pill
                    x={x + w - 6}
                    y={narrow ? y - 12 : y + h - 10}
                    text="còn đồ bên trong"
                    tone="bad"
                    anchor="end"
                  />
                )}
              </Folder>
            </Spot>
          );
        const origin = boxes.find((item) => item.path === source);
        return (
          <Spot key={path} id={path}>
            <Mover
              at={middle(box)}
              from={path === target && origin ? middle(origin) : undefined}
            >
              <Strip
                w={w}
                h={h}
                text={fitText(name, narrow ? 15 : 18, w - 20)}
                size={narrow ? 15 : 18}
              />
              {read?.path === path && (
                <Pill
                  x={w - 4}
                  y={h / 2 - 14}
                  text="đọc được"
                  tone="good"
                  anchor="end"
                />
              )}
            </Mover>
          </Spot>
        );
      })}
      {(() => {
        const index = outside(entries).indexOf(state.cwd);
        const home = boxes.find(({ path }) => path === state.cwd);
        const place: Point | null = home
          ? [home.x + home.w - 26, home.y + (narrow ? 16 : 18)]
          : index >= 0
            ? [chip(index)[0] + (narrow ? 100 : 86), chip(index)[1] + 14]
            : null;
        return (
          place && (
            <Mover at={place}>
              <g transform={`scale(${narrow ? 0.7 : 0.9})`}>
                <Person />
              </g>
            </Mover>
          )
        );
      })()}
    </>
  );
}
