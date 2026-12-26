import {
  Crate,
  Mover,
  Person,
  Phone,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { JOBS, type CicdState, type JobId } from "./cicd-state";

const WIDE = {
  gate: [112, 124] as const,
  at: {
    lint: [372, 78],
    test: [372, 248],
    build: [556, 166],
    staging: [730, 166],
    production: [904, 166],
  } as Record<JobId, Point>,
  before: {
    lint: [264, 90],
    test: [264, 260],
    build: [464, 178],
    staging: [643, 178],
    production: [817, 178],
  } as Record<JobId, Point>,
  desk: [16, 92, 180, 148] as const,
  phone: [972, 60, 114, 216] as const,
  crate: [66, 50] as const,
};
const TALL = {
  gate: [116, 80] as const,
  at: {
    lint: [100, 142],
    test: [290, 142],
    build: [290, 264],
    staging: [100, 264],
    production: [100, 386],
  } as Record<JobId, Point>,
  before: {
    lint: [100, 80],
    test: [290, 80],
    build: [290, 203],
    staging: [195, 272],
    production: [100, 325],
  } as Record<JobId, Point>,
  desk: [8, 6, 374, 50] as const,
  phone: [186, 342, 198, 84] as const,
  crate: [64, 36] as const,
};

/** Doors in a row. A parcel passes a door only when its check is good. */
export function CicdPicture({ moment, narrow }: PictureProps<CicdState>) {
  const { state } = moment;
  const place = narrow ? TALL : WIDE;
  const { jobs, commit } = state;
  const [gw, gh] = place.gate;
  const [dx, dy, dw, dh] = place.desk;
  const done = (id: JobId) => jobs[id] === "success";
  const ran = state.run > 0;
  const checked = done("lint") && done("test");
  /** In the doorway once the check runs or is good, before it otherwise. */
  const spot = (id: JobId): Point =>
    jobs[id] === "running" || done(id)
      ? [place.at[id][0], place.at[id][1] + 12]
      : place.before[id];
  const later = ["build", "staging", "production"] as const;
  const next = later.find((id) => !done(id)) ?? "production";
  const parcels: readonly { key: string; at: Point; stuck: boolean }[] = !ran
    ? []
    : checked
      ? [{ key: "one", at: spot(next), stuck: jobs[next] === "failure" }]
      : (["lint", "test"] as const).map((id) => ({
          key: id,
          at: spot(id),
          stuck: jobs[id] === "failure",
        }));
  const desk: Point = narrow ? [195, 60] : [106, 200];
  const pipe = (id: JobId): readonly Point[] => {
    const [x, y] = place.at[id];
    if (narrow) {
      const ways: Record<JobId, readonly Point[]> = {
        lint: [
          [100, 56],
          [100, 102],
        ],
        test: [
          [290, 56],
          [290, 102],
        ],
        build: [
          [290, 182],
          [290, 224],
        ],
        staging: [
          [232, 264],
          [158, 264],
        ],
        production: [
          [100, 304],
          [100, 346],
        ],
      };
      return ways[id];
    }
    if (id === "lint" || id === "test")
      return [
        [dx + dw, 166],
        [222, 166],
        [222, y + 12],
        [x - gw / 2, y + 12],
      ];
    const from = id === "build" ? 444 : id === "staging" ? 612 : 786;
    return [
      [from, 178],
      [x - gw / 2, 178],
    ];
  };
  const broken = state.broken.length > 0;
  const live = done("production") || !ran;
  return (
    <>
      {JOBS.map(({ id, needs }) => (
        <Pipe
          key={id}
          points={pipe(id)}
          state={
            jobs[id] === "skipped"
              ? "cut"
              : ran && (needs as readonly JobId[]).every(done)
                ? "ok"
                : "idle"
          }
        />
      ))}
      {narrow ? (
        <Pipe
          points={[
            [100, 182],
            [100, 203],
            [262, 203],
          ]}
          state={done("lint") ? "ok" : "idle"}
        />
      ) : (
        <>
          <Pipe
            points={[
              [428, 90],
              [444, 90],
              [444, 178],
            ]}
            state={done("lint") ? "ok" : "idle"}
          />
          <Pipe
            points={[
              [428, 260],
              [444, 260],
              [444, 178],
            ]}
            state={done("test") ? "ok" : "idle"}
          />
        </>
      )}
      <Pipe
        points={
          narrow
            ? [
                [158, 384],
                [190, 384],
              ]
            : [
                [960, 178],
                [976, 178],
              ]
        }
        state={live ? "ok" : "idle"}
      />
      <Spot id="commit">
        <rect
          className="pic-shade"
          x={dx + 5}
          y={dy + 6}
          width={dw}
          height={dh}
          rx={14}
        />
        <rect
          x={dx}
          y={dy}
          width={dw}
          height={dh}
          rx={14}
          fill="var(--box)"
          stroke={broken ? "var(--error)" : "none"}
          strokeWidth={4}
        />
        {narrow ? (
          <>
            <Words x={26} y={38} size={18} weight={700}>
              Máy của bạn
            </Words>
            <Pill
              x={370}
              y={16}
              text={broken ? "code có lỗi" : "code tốt"}
              tone={broken ? "bad" : "good"}
              anchor="end"
            />
          </>
        ) : (
          <>
            <Words x={106} y={130} size={20} weight={700} anchor="middle">
              Máy của bạn
            </Words>
            <path
              d="M46 154h72M46 174h46M46 194h88"
              stroke="var(--off)"
              strokeWidth={9}
              strokeLinecap="round"
            />
            {broken && (
              <path
                d="M46 174h62"
                stroke="var(--error)"
                strokeWidth={9}
                strokeLinecap="round"
              />
            )}
            <Pill
              x={106}
              y={204}
              text={broken ? "code có lỗi" : "code tốt"}
              tone={broken ? "bad" : "good"}
              anchor="middle"
            />
          </>
        )}
      </Spot>
      {JOBS.map(({ id }) => {
        const [x, y] = place.at[id];
        const status = jobs[id];
        const failed = status === "failure";
        const open = status === "success" || status === "running";
        const color = failed
          ? "var(--error)"
          : status === "success"
            ? "var(--good)"
            : "var(--ink)";
        const top = y - gh / 2;
        return (
          <Spot key={id} id={id}>
            <rect
              x={x - gw / 2 + 5}
              y={top + 26}
              width={gw - 10}
              height={gh - 26}
              fill={
                open ? "var(--box)" : failed ? "var(--error)" : "var(--off)"
              }
            />
            {!open && (
              <path
                d={
                  failed
                    ? `M${x - 16} ${y - 4}l32 32m0 -32l-32 32`
                    : `M${x} ${top + 30}V${y + gh / 2}`
                }
                stroke={failed ? "var(--ground)" : "var(--ink-soft)"}
                strokeWidth={failed ? 9 : 3}
                strokeLinecap="round"
              />
            )}
            <path
              d={`M${x - gw / 2 + 5} ${y + gh / 2}V${top + 15}H${x + gw / 2 - 5}V${y + gh / 2}`}
              fill="none"
              stroke={color}
              strokeWidth={10}
              strokeLinejoin="round"
            />
            <rect
              x={x - gw / 2}
              y={top}
              width={gw}
              height={30}
              rx={6}
              fill={color}
            />
            <Words x={x} y={top + 21} weight={700} anchor="middle" tone="paper">
              {id}
            </Words>
            {status === "waiting" && (
              <g
                transform={
                  narrow
                    ? `translate(${x} ${y + 16}) scale(0.95)`
                    : `translate(${x} ${y + 28}) scale(1.5)`
                }
              >
                <Person />
              </g>
            )}
            {!narrow && (
              <Words
                x={x}
                y={y + gh / 2 + 23}
                size={15}
                weight={600}
                anchor="middle"
                tone={failed ? "bad" : "soft"}
              >
                {
                  {
                    idle: "",
                    queued: "đang chờ",
                    running: "đang kiểm",
                    success:
                      id === "staging" ? `có bản ${state.staging}` : "đạt",
                    failure: "hỏng",
                    skipped: "không mở",
                    waiting: "chờ người duyệt",
                  }[status]
                }
              </Words>
            )}
          </Spot>
        );
      })}
      <Phone
        x={place.phone[0]}
        y={place.phone[1]}
        w={place.phone[2]}
        h={place.phone[3]}
        who="Khách"
        title={`Bản ${state.production}`}
        state={live && ran ? "mới" : "như cũ"}
        tone="good"
      />
      {parcels.map(({ key, at, stuck }) => (
        <Mover key={`${key}-${state.run}`} at={at} from={desk}>
          <g transform={stuck ? "rotate(-9)" : undefined}>
            <Crate
              w={place.crate[0]}
              h={place.crate[1]}
              label={`bản ${commit}`}
              color="var(--slip)"
              state={stuck ? "bad" : "on"}
              size={14}
            />
          </g>
        </Mover>
      ))}
    </>
  );
}
