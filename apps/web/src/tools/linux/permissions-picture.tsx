import {
  Lock,
  Mover,
  Packet,
  Person,
  Pill,
  Pipe,
  Spot,
  Strip,
  Words,
} from "../../visualization/picture-kit";
import { fitText, type Point } from "../../visualization/picture-stage-context";
import { readOnlyCommand } from "../../visualization/moment";
import type { PictureProps } from "../../visualization/story";
import { permissionRows, type LinuxSystem } from "./linux-system/linux-system";
import { accessClass } from "./system-scenes";

const LOCKS = [
  { id: "owner", title: "Chủ", shift: 6 },
  { id: "group", title: "Nhóm", shift: 3 },
  { id: "other", title: "Người khác", shift: 0 },
] as const;

/** One door with three locks. The system tries only one of them. */
export function PermissionsPicture({
  moment,
  narrow,
}: PictureProps<LinuxSystem>) {
  const rows = permissionRows(moment.state);
  const [command, ...args] = readOnlyCommand(moment);
  const operand = args.at(-1);
  const touched =
    moment.event?.payload.path ??
    rows.find(({ path, name }) => operand === path || operand?.endsWith(name))
      ?.path;
  const file =
    rows.find(({ path }) => path === touched) ??
    rows.find(({ name }) => name === "private.txt") ??
    rows[0]!;
  const mode = Number.parseInt(file.mode, 8);
  const access = accessClass(file.owner, file.group);
  const tried = LOCKS.findIndex(({ id }) => id === access);
  const reading = command === "cat" && touched !== undefined;
  const refusedChange =
    command === "chmod" && moment.run?.result.status === "failed";
  const allowed = Boolean((mode >> LOCKS[tried]!.shift) & 4);

  const door = narrow
    ? ([8, 78, 374, 210] as const)
    : ([318, 10, 430, 252] as const);
  const lock = (index: number): Point =>
    narrow ? [44, 146 + index * 54] : [366, 98 + index * 64];
  const person: Point = narrow ? [40, 38] : [130, 108];
  const [lx, ly] = lock(tried);
  const sheet = narrow
    ? ([214, 304, 168, 54] as const)
    : ([856, 74, 210, 120] as const);
  const way: Point[] = narrow
    ? [
        [22, 62],
        [22, ly],
        [lx, ly],
      ]
    : [
        [186, 118],
        [252, 118],
        [252, ly],
        [lx, ly],
      ];
  const beyond: Point[] = narrow
    ? [
        [lx, ly],
        [360, ly],
        [360, sheet[1]],
      ]
    : [
        [lx, ly],
        [800, ly],
        [800, 134],
        [856, 134],
      ];
  const chip = (index: number) =>
    narrow
      ? ([
          8 + (index % 3) * 126,
          378 + Math.floor(index / 3) * 42,
          122,
          34,
        ] as const)
      : ([20 + index * 212, 284, 204, 38] as const);
  return (
    <>
      <Pipe points={way} state={reading ? "ok" : "idle"} />
      <Pipe
        points={narrow ? beyond.slice(1) : beyond.slice(1)}
        state={reading ? (allowed ? "ok" : "cut") : "idle"}
      />
      <Spot id="user">
        <g
          transform={`translate(${person[0]} ${person[1]}) scale(${narrow ? 1.15 : 2.5})`}
        >
          <Person />
        </g>
        <Words
          x={narrow ? 72 : 130}
          y={narrow ? 34 : 196}
          size={narrow ? 19 : 22}
          weight={700}
          anchor={narrow ? "start" : "middle"}
        >
          Bạn: learner
        </Words>
        <Words
          x={narrow ? 72 : 130}
          y={narrow ? 56 : 222}
          weight={600}
          anchor={narrow ? "start" : "middle"}
          tone="soft"
        >
          nhóm learners
        </Words>
      </Spot>
      <rect
        className="pic-shade"
        x={door[0] + 5}
        y={door[1] + 6}
        width={door[2]}
        height={door[3]}
        rx={10}
      />
      <rect
        x={door[0]}
        y={door[1]}
        width={door[2]}
        height={door[3]}
        rx={10}
        fill="var(--box)"
        stroke="var(--ink)"
        strokeWidth={5}
      />
      <Words
        x={door[0] + 20}
        y={door[1] + 34}
        size={narrow ? 18 : 22}
        weight={700}
      >
        {file.name}
      </Words>
      <Pill
        x={door[0] + door[2] - 12}
        y={door[1] + 10}
        text={file.mode}
        tone="ink"
        anchor="end"
        size={narrow ? 16 : 20}
      />
      {LOCKS.map(({ id, title, shift }, index) => {
        const open = Boolean((mode >> shift) & 4);
        const [x, y] = lock(index);
        const chosen = reading && index === tried;
        const skipped = reading && index !== tried;
        const who =
          id === "owner" ? file.owner : id === "group" ? file.group : "còn lại";
        return (
          <Spot key={id} id={`class:${id}`}>
            <g opacity={skipped ? 0.4 : 1}>
              <rect
                x={door[0] + 12}
                y={y - (narrow ? 24 : 28)}
                width={door[2] - 24}
                height={narrow ? 48 : 56}
                rx={8}
                fill="var(--stage)"
                stroke={chosen ? "var(--ink)" : "none"}
                strokeWidth={4}
              />
              <g transform={`translate(${x} ${y + 3})`}>
                <Lock open={open} size={narrow ? 0.85 : 1} />
              </g>
              <Words x={x + 34} y={y + 7} size={narrow ? 17 : 20} weight={700}>
                {title}
              </Words>
              <Words
                x={x + (narrow ? 138 : 156)}
                y={y + 6}
                weight={600}
                tone="soft"
              >
                {who}
              </Words>
              <Words
                x={door[0] + door[2] - 26}
                y={y + 6}
                weight={700}
                anchor="end"
                tone={open ? "good" : "bad"}
              >
                {open ? "mở" : "khóa"}
              </Words>
            </g>
          </Spot>
        );
      })}
      <g opacity={reading && !allowed ? 0.45 : 1}>
        <rect
          className="pic-shade"
          x={sheet[0] + 4}
          y={sheet[1] + 5}
          width={sheet[2]}
          height={sheet[3]}
        />
        <rect
          x={sheet[0]}
          y={sheet[1]}
          width={sheet[2]}
          height={sheet[3]}
          rx={4}
          fill="var(--slip)"
          stroke="var(--slip-line)"
          strokeWidth={1.5}
        />
        <path
          d={
            narrow
              ? `M${sheet[0] + 16} 322h110M${sheet[0] + 16} 340h74`
              : `M${sheet[0] + 22} 104h150M${sheet[0] + 22} 134h110M${sheet[0] + 22} 164h134`
          }
          stroke="var(--slip-ink)"
          strokeWidth={narrow ? 8 : 11}
          strokeLinecap="round"
          opacity={0.4}
        />
      </g>
      {(reading || refusedChange) && (
        <Pill
          x={narrow ? 8 : sheet[0] + sheet[2] / 2}
          y={narrow ? 314 : 212}
          text={
            refusedChange
              ? "Không được đổi khóa"
              : allowed
                ? "Đọc được"
                : "Bị từ chối"
          }
          tone={reading && allowed ? "good" : "bad"}
          anchor={narrow ? "start" : "middle"}
          size={narrow ? 16 : 19}
        />
      )}
      {reading && (
        <Mover
          key={`${file.path}-${file.mode}`}
          at={
            allowed
              ? narrow
                ? [336, 331]
                : [1028, 134]
              : narrow
                ? [280, ly]
                : [276, ly]
          }
          from={person}
          via={
            allowed
              ? [...way, ...beyond.slice(1)]
              : way.slice(0, narrow ? 3 : 2)
          }
        >
          <Packet
            text="đọc"
            w={narrow ? 52 : 60}
            h={narrow ? 34 : 44}
            lost={!allowed}
          />
        </Mover>
      )}
      {rows.map((item, index) => {
        const [x, y, w, h] = chip(index);
        const own = accessClass(item.owner, item.group);
        const { shift } = LOCKS.find(({ id }) => id === own)!;
        const readable = Boolean((Number.parseInt(item.mode, 8) >> shift) & 4);
        const chosen = item.path === file.path;
        return (
          <Spot key={item.path} id={item.path}>
            <g transform={`translate(${x} ${y + h / 2})`}>
              {chosen ? (
                <Strip
                  w={w}
                  h={h}
                  text={fitText(
                    narrow ? item.name.replace(".txt", "") : item.name,
                    narrow ? 14 : 16,
                    w - 16,
                  )}
                  size={narrow ? 14 : 16}
                />
              ) : (
                <>
                  <rect
                    x={0}
                    y={-h / 2}
                    width={w}
                    height={h}
                    rx={6}
                    fill="var(--box)"
                  />
                  <Words
                    x={narrow ? 8 : 11}
                    y={5}
                    size={narrow ? 14 : 16}
                    weight={600}
                    tone={readable ? "ink" : "soft"}
                  >
                    {fitText(
                      narrow ? item.name.replace(".txt", "") : item.name,
                      narrow ? 14 : 16,
                      w - 12,
                    )}
                  </Words>
                </>
              )}
            </g>
          </Spot>
        );
      })}
    </>
  );
}
