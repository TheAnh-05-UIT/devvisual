import {
  Mover,
  Person,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import {
  GIT_LESSON_BRANCHES,
  headCommit,
  type GitRepository,
} from "./git-repository";
import { mainLine } from "./git-scene";
import { GitSheet } from "./git-sheet";

/** Saved pages on two tracks, and the page on the table of the learner. */
export function BranchesPicture({
  moment,
  narrow,
}: PictureProps<GitRepository>) {
  const { state, event } = moment;
  const head = headCommit(state);
  const onMain = mainLine(state);
  const count = Math.max(state.commits.length, 4);
  const [w, h] = narrow
    ? [122, Math.min(56, 250 / count)]
    : [count > 5 ? 108 : 150, 72];
  const place = (id: string): Point => {
    const index = state.commits.findIndex((item) => item.id === id);
    const main = onMain.has(id);
    return narrow
      ? [main ? 104 : 286, 62 + index * (248 / (count - 1))]
      : [
          (count > 5 ? 70 : 92) +
            index * ((count > 5 ? 650 : 606) / (count - 1)),
          main ? 98 : 230,
        ];
  };
  const route = (from: Point, to: Point): Point[] =>
    from[0] === to[0] || from[1] === to[1]
      ? [from, to]
      : narrow
        ? // Leave the older page sideways, or reach the newer one sideways.
          from[0] < to[0]
          ? [from, [to[0], from[1]], to]
          : [from, [from[0], to[1]], to]
        : from[1] < to[1]
          ? [from, [from[0], to[1]], to]
          : [from, [to[0], from[1]], to];
  const table: Point = narrow ? [252, 392] : [936, 150];
  const [tw, th] = narrow ? [244, 92] : [250, 132];
  const clash = Boolean(state.merge?.conflicts.length);
  const fresh =
    event?.type === "git.commit.created" ||
    event?.type === "git.merge.committed"
      ? head.id
      : null;
  return (
    <>
      {state.commits.flatMap(({ id, parents }) =>
        parents.map((parent) => (
          <Pipe
            key={`${id}-${parent}`}
            points={route(place(parent), place(id))}
          />
        )),
      )}
      {clash && state.merge && (
        <Pipe
          points={
            narrow
              ? [
                  place(state.merge.target),
                  [place(state.merge.target)[0], table[1] - th / 2],
                ]
              : [
                  place(state.merge.target),
                  [table[0], place(state.merge.target)[1]],
                  [table[0], table[1] + th / 2],
                ]
          }
          state="slow"
        />
      )}
      {state.commits.map(({ id, files }) => {
        const [x, y] = place(id);
        return (
          <Spot key={id} id={`commit:${id}`}>
            <Mover at={[x, y]} from={id === fresh ? table : undefined}>
              <GitSheet files={files} w={w} h={h} size={narrow ? 15 : 20} />
            </Mover>
            <Words
              x={narrow ? (onMain.has(id) ? 38 : 352) : x - w / 2}
              y={narrow ? y + 6 : onMain.has(id) ? y + 57 : y - 43}
              size={15}
              weight={700}
              anchor={narrow && onMain.has(id) ? "end" : "start"}
              tone="soft"
            >
              {id}
            </Words>
          </Spot>
        );
      })}
      {GIT_LESSON_BRANCHES.map((branch) => {
        const tip = state.branches[branch];
        if (!tip) return null;
        const [x, y] = place(tip);
        const here = branch === state.currentBranch;
        // Both labels can sit on one page: main before it, topic after it.
        const at: Point = narrow
          ? [branch === "topic" && onMain.has(tip) ? 262 : 196, y - 14]
          : [x, branch === "main" ? y - 70 : y + 47];
        return (
          <Mover key={branch} at={at}>
            {here && (
              <g
                transform={
                  narrow
                    ? "translate(0 -15) scale(0.7)"
                    : "translate(60 13) scale(0.82)"
                }
              >
                <Person />
              </g>
            )}
            <Pill
              x={0}
              y={0}
              text={branch}
              tone={here ? "ink" : "plain"}
              anchor="middle"
              size={narrow ? 14 : 16}
            />
          </Mover>
        );
      })}
      <Spot id="worktree">
        {narrow ? (
          <>
            <Words x={12} y={386} size={18} weight={700}>
              Bàn của bạn
            </Words>
            <Words
              x={12}
              y={409}
              size={14}
              weight={600}
              tone={clash ? "bad" : "soft"}
            >
              {clash ? "hai dòng đụng" : `nhánh ${state.currentBranch}`}
            </Words>
          </>
        ) : (
          <>
            <Words x={table[0]} y={48} size={22} weight={700} anchor="middle">
              Bàn của bạn
            </Words>
            <Words
              x={table[0]}
              y={72}
              weight={600}
              anchor="middle"
              tone={clash ? "bad" : "soft"}
            >
              {clash
                ? "hai dòng đụng nhau"
                : `đang ở nhánh ${state.currentBranch}`}
            </Words>
            <path
              d={`M${table[0] - 112} 232V318M${table[0] + 112} 232V318`}
              stroke="var(--ink)"
              strokeWidth={12}
              strokeLinecap="round"
            />
          </>
        )}
        <rect
          x={table[0] - tw / 2 - (narrow ? 4 : 18)}
          y={table[1] + th / 2 + 4}
          width={tw + (narrow ? 8 : 36)}
          height={narrow ? 9 : 20}
          rx={narrow ? 4 : 6}
          fill="var(--ink)"
        />
        <g transform={`translate(${table[0]} ${table[1]})`}>
          <GitSheet
            files={state.workingTree}
            w={tw}
            h={th}
            named={!narrow || !state.workingTree["notes.txt"]}
            size={narrow ? 17 : 24}
          />
        </g>
      </Spot>
    </>
  );
}
