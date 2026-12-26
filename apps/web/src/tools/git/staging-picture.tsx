import {
  Mover,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import {
  GIT_LESSON_PATHS,
  headCommit,
  type GitRepository,
} from "./git-repository";
import { GitSheet } from "./git-sheet";

type Files = GitRepository["workingTree"];

const same = (left: Files, right: Files) =>
  GIT_LESSON_PATHS.every((path) => left[path] === right[path]);

/** Two tables and a cabinet. A copy of the page moves from left to right. */
export function StagingPicture({
  moment,
  narrow,
}: PictureProps<GitRepository>) {
  const { state, event } = moment;
  const head = headCommit(state);
  const places: readonly Point[] = narrow
    ? [
        [262, 72],
        [262, 218],
        [262, 364],
      ]
    : [
        [176, 130],
        [546, 130],
        [916, 130],
      ];
  const [w, h] = narrow ? [226, 96] : [250, 126];
  const stages = [
    {
      id: "worktree",
      title: "Bàn của bạn",
      note: "đang sửa",
      files: state.workingTree,
    },
    { id: "index", title: "Bàn chờ", note: "git add", files: state.index },
    { id: "head", title: "Tủ đã cất", note: "git commit", files: head.files },
  ] as const;
  const arriving =
    event?.type === "git.index.updated"
      ? 1
      : event?.type === "git.commit.created"
        ? 2
        : 0;
  const saved = state.commits.slice(-3).reverse();
  return (
    <>
      {[0, 1].map((index) => {
        const [from, to] = [places[index]!, places[index + 1]!];
        const equal = same(stages[index]!.files, stages[index + 1]!.files);
        const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        return (
          <g key={index}>
            <Pipe
              points={
                narrow
                  ? [
                      [from[0], from[1] + h / 2],
                      [to[0], to[1] - h / 2],
                    ]
                  : [
                      [from[0] + w / 2, from[1]],
                      [to[0] - w / 2, to[1]],
                    ]
              }
              state={arriving === index + 1 ? "ok" : "idle"}
            />
            {!equal && (
              <Pill
                x={narrow ? middle[0] + 14 : middle[0]}
                y={narrow ? middle[1] - 14 : middle[1] - 48}
                text="khác nhau"
                tone="ink"
                anchor={narrow ? "start" : "middle"}
                size={narrow ? 14 : 16}
              />
            )}
          </g>
        );
      })}
      {stages.map(({ id, title, note, files }, index) => {
        const [x, y] = places[index]!;
        const table = y + h / 2 + 4;
        return (
          <Spot key={id} id={id}>
            <rect
              x={x - w / 2}
              y={y - h / 2}
              width={w}
              height={h}
              fill="transparent"
            />
            {narrow ? (
              <>
                <Words x={14} y={y - 8} size={18} weight={700}>
                  {title}
                </Words>
                <Words x={14} y={y + 15} size={15} weight={600} tone="soft">
                  {index === 2 ? head.id : note}
                </Words>
                <path
                  d={`M10 ${table + 5}H380`}
                  stroke="var(--pipe)"
                  strokeWidth={9}
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                <Words x={x} y={38} size={22} weight={700} anchor="middle">
                  {title}
                </Words>
                {index < 2 ? (
                  <>
                    <path
                      d={`M${x - 112} ${table + 10}V318M${x + 112} ${table + 10}V318`}
                      stroke="var(--ink)"
                      strokeWidth={12}
                      strokeLinecap="round"
                    />
                    <rect
                      x={x - 146}
                      y={table}
                      width={292}
                      height={20}
                      rx={6}
                      fill="var(--ink)"
                    />
                  </>
                ) : (
                  <>
                    <rect
                      x={x - 146}
                      y={table}
                      width={292}
                      height={126}
                      rx={8}
                      fill="var(--ink)"
                    />
                    {[0, 1, 2].map((row) => (
                      <g key={row}>
                        <rect
                          x={x - 136}
                          y={table + 9 + row * 38}
                          width={272}
                          height={32}
                          rx={4}
                          fill={saved[row] ? "var(--box)" : "var(--stage)"}
                          opacity={saved[row] ? 1 : 0.35}
                        />
                        {saved[row] && (
                          <>
                            <Words
                              x={x - 122}
                              y={table + 31 + row * 38}
                              weight={700}
                            >
                              {saved[row].id}
                            </Words>
                            <rect
                              x={x + 84}
                              y={table + 21 + row * 38}
                              width={38}
                              height={8}
                              rx={4}
                              fill="var(--off)"
                            />
                          </>
                        )}
                      </g>
                    ))}
                  </>
                )}
              </>
            )}
            <g transform={`translate(${x} ${y})`}>
              <GitSheet
                files={files}
                w={w}
                h={h}
                named={!narrow || !files["notes.txt"]}
                size={narrow ? 18 : 24}
              />
            </g>
          </Spot>
        );
      })}
      {arriving > 0 && (
        <Mover
          key={`${arriving}-${JSON.stringify(stages[arriving]!.files)}`}
          at={places[arriving]!}
          from={places[arriving - 1]!}
        >
          <GitSheet
            files={stages[arriving]!.files}
            w={w}
            h={h}
            named={!narrow || !stages[arriving]!.files["notes.txt"]}
            size={narrow ? 18 : 24}
          />
        </Mover>
      )}
    </>
  );
}
