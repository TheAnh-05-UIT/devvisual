import {
  Mover,
  Packet,
  Person,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import { readOnlyCommand } from "../../visualization/moment";
import type { PictureProps } from "../../visualization/story";
import {
  initialLinuxSystem,
  processStatus,
  type LinuxSystem,
} from "./linux-system/linux-system";

const PIDS = initialLinuxSystem.processes;

const STATUS = {
  R: { text: "đang chạy", tone: "good" },
  S: { text: "đợi việc", tone: "quiet" },
  T: { text: "tạm dừng", tone: "ink" },
} as const;

/** The signal of this moment and whether it was let through. */
function signalOf({ event, run, before }: PictureProps<LinuxSystem>["moment"]) {
  if (event) {
    const pid = Number(event.payload.pid);
    const last = before.processes.find((entry) => entry.pid === pid);
    const name =
      event.type === "linux.process.stopped"
        ? "STOP"
        : event.type === "linux.process.continued"
          ? "CONT"
          : event.payload.signal === "KILL"
            ? "KILL"
            : "TERM";
    // A letter that already waited does not travel again.
    return { pid, name, waited: Boolean(last?.pendingTermination), sent: true };
  }
  const [command, ...args] = readOnlyCommand({ event, run, before } as never);
  if (command !== "kill" || run?.result.status !== "failed") return null;
  return {
    pid: Number(args.at(-1)),
    name: args.length > 1 ? args[0]!.replace("-", "") : "TERM",
    waited: false,
    sent: false,
  };
}

/** Three rooms with a letter box each. A signal is a letter. */
export function ProcessesPicture({
  moment,
  narrow,
}: PictureProps<LinuxSystem>) {
  const { state } = moment;
  const signal = signalOf(moment);
  const room = (index: number) =>
    narrow
      ? ([150, 74 + index * 122, 232, 108] as const)
      : ([310 + index * 262, 12, 240, 212] as const);
  const box = (index: number): Point => {
    const [x, y, w] = room(index);
    return narrow ? [92, y + 54] : [x + w / 2, 262];
  };
  const way = (index: number): Point[] =>
    narrow
      ? [[26, 58], [26, box(index)[1]], box(index)]
      : [[240, 312], [box(index)[0], 312], box(index)];
  return (
    <>
      {PIDS.map(({ pid }, index) => (
        <Pipe
          key={pid}
          points={way(index)}
          state={signal?.pid === pid ? (signal.sent ? "ok" : "slow") : "idle"}
        />
      ))}
      <Spot id="shell">
        <rect
          x={narrow ? 8 : 20}
          y={narrow ? 8 : 176}
          width={narrow ? 374 : 226}
          height={narrow ? 50 : 146}
          rx={12}
          fill="var(--ink)"
        />
        <Words
          x={narrow ? 26 : 42}
          y={narrow ? 40 : 212}
          size={20}
          weight={700}
          tone="paper"
        >
          Bạn gõ lệnh
        </Words>
        <Words
          x={narrow ? 366 : 42}
          y={narrow ? 40 : 254}
          size={narrow ? 18 : 20}
          weight={700}
          anchor={narrow ? "end" : "start"}
          tone="paper"
          mono
        >
          {signal ? `kill -${signal.name}` : "$ _"}
        </Words>
      </Spot>
      {PIDS.map(({ pid, command, owner }, index) => {
        const entry = state.processes.find((item) => item.pid === pid);
        const [x, y, w, h] = room(index);
        const [bx, by] = box(index);
        const status = entry && processStatus(entry);
        const frozen = status === "T";
        const arrives = signal?.pid === pid ? signal : null;
        const letter = entry?.pendingTermination
          ? "TERM"
          : arrives && !arrives.waited
            ? arrives.name
            : null;
        const body: Point = narrow ? [x + 44, y + 60] : [x + w / 2, y + 108];
        return (
          <Spot key={pid} id={`pid:${pid}`}>
            {entry ? (
              <>
                <rect
                  className="pic-shade"
                  x={x + 5}
                  y={y + 6}
                  width={w}
                  height={h}
                  rx={12}
                />
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={12}
                  fill={frozen ? "var(--off)" : "var(--box)"}
                />
                <Words
                  x={x + 14}
                  y={y + (narrow ? 28 : 32)}
                  size={narrow ? 17 : 19}
                  weight={700}
                >
                  {command}
                </Words>
                <g
                  transform={`translate(${body[0]} ${body[1]}) scale(${narrow ? 1.25 : 2})`}
                >
                  <Person
                    color={
                      frozen
                        ? "var(--ink-soft)"
                        : status === "R"
                          ? "var(--pipe)"
                          : "var(--ink)"
                    }
                  />
                </g>
                {frozen && (
                  <path
                    d={
                      narrow
                        ? `M${body[0] + 38} ${body[1] - 14}v28m13 0v-28`
                        : `M${body[0] + 58} ${body[1] - 20}v42m19 0v-42`
                    }
                    stroke="var(--ink)"
                    strokeWidth={narrow ? 8 : 11}
                    strokeLinecap="round"
                  />
                )}
                {status === "R" && (
                  <path
                    d={
                      narrow
                        ? `M${body[0] + 32} ${body[1] - 13}l22 13l-22 13Z`
                        : `M${body[0] + 52} ${body[1] - 20}l35 21l-35 21Z`
                    }
                    fill="var(--lamp)"
                  />
                )}
                <Words
                  x={narrow ? x + w - 12 : x + 14}
                  y={narrow ? y + 62 : y + h - 18}
                  size={15}
                  weight={600}
                  tone="soft"
                  anchor={narrow ? "end" : "start"}
                >
                  {owner === "root" ? `của root, ${pid}` : `PID ${pid}`}
                </Words>
                <Pill
                  x={x + w - 10}
                  y={y + h - (narrow ? 36 : 37)}
                  text={STATUS[status!].text}
                  tone={STATUS[status!].tone}
                  anchor="end"
                  size={narrow ? 14 : 15}
                />
              </>
            ) : (
              <>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={12}
                  className="pic-slot pic-slot-strong"
                />
                <Words
                  x={x + w / 2}
                  y={y + h / 2 + 6}
                  size={18}
                  weight={700}
                  anchor="middle"
                >
                  đã tắt
                </Words>
              </>
            )}
            <rect
              x={bx - (narrow ? 42 : 58)}
              y={by - (narrow ? 34 : 31)}
              width={narrow ? 84 : 116}
              height={narrow ? 68 : 60}
              rx={8}
              fill="var(--stage)"
              stroke="var(--ink)"
              strokeWidth={5}
            />
            {letter && (
              <Mover
                key={`${letter}-${entry?.pendingTermination ?? "gone"}`}
                at={[bx, by]}
                from={arrives && !arrives.waited ? way(index)[0] : undefined}
                via={way(index).slice(1, 2)}
              >
                <Packet
                  text={letter}
                  w={narrow ? 66 : 82}
                  h={narrow ? 46 : 46}
                  lost={arrives?.sent === false}
                />
              </Mover>
            )}
          </Spot>
        );
      })}
      {signal?.sent === false && PIDS.some(({ pid }) => pid === signal.pid) && (
        <Pill
          x={narrow ? 370 : 133}
          y={narrow ? 50 : 278}
          text="không có quyền"
          tone="bad"
          anchor={narrow ? "end" : "middle"}
        />
      )}
    </>
  );
}
