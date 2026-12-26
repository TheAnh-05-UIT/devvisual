import {
  Machine,
  Mover,
  Person,
  Phone,
  Pill,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import { line, type Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import type { NetworkState } from "./network-request";

type Door = Readonly<{
  title: string;
  open: boolean;
  shut: boolean;
  /** What the door says once it was tried. */
  answer: string | null;
}>;

function doorsOf(state: NetworkState): readonly Door[] {
  return [
    {
      title: "Tìm địa chỉ",
      open: state.dns === "resolved",
      shut: state.dns === "nxdomain",
      answer:
        state.dns === "resolved"
          ? state.address
          : state.dns === "nxdomain"
            ? "Không có tên này"
            : null,
    },
    {
      title: "Nối máy",
      open: state.tcp === "established",
      shut: state.tcp === "refused",
      answer:
        state.tcp === "established"
          ? `Cổng ${state.port} đang nghe`
          : state.tcp === "refused"
            ? `Cổng ${state.port} từ chối`
            : null,
    },
    {
      title: "Xin trang",
      open: state.http === 200,
      shut: state.http === 404,
      answer:
        state.http === 200
          ? "200, có trang"
          : state.http === 404
            ? "404, không có trang"
            : null,
    },
  ];
}

function DoorShape({
  x,
  y,
  w,
  h,
  door,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  door: Door;
}) {
  const leaf = door.open ? w * 0.26 : w - 12;
  const color = door.shut ? "var(--error)" : "var(--pipe)";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="var(--ink)" />
      <rect
        x={x + 6}
        y={y + 6}
        width={w - 12}
        height={h - 6}
        fill={door.open ? "var(--box)" : "var(--ink)"}
      />
      <path
        className="pic-leaf"
        d={
          door.open
            ? `M${x + 6} ${y + 6}l${leaf} 8v${h - 22}l${-leaf} 8Z`
            : `M${x + 6} ${y + 6}h${leaf}v${h - 6}h${-leaf}Z`
        }
        fill={color}
      />
      <circle
        cx={x + 6 + leaf - 11}
        cy={y + h * 0.56}
        r={4.5}
        fill="var(--slip)"
      />
      {door.shut && (
        <path
          d={`M${x + w / 2 - 15} ${y + h * 0.3 - 15}l30 30m0 -30l-30 30`}
          stroke="var(--box)"
          strokeWidth={8}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

const WIDE = { doors: [282, 502, 722], w: 104, h: 156, top: 84, floor: 240 };
const TALL = { doors: [100, 194, 288], w: 58, h: 80 };

export function NetworkPicture({ moment, narrow }: PictureProps<NetworkState>) {
  const { state } = moment;
  const doors = doorsOf(state);
  // How far the request got: 0 at home, 1 to 3 at a door, 4 at the page.
  const reached =
    state.http === 200
      ? 4
      : state.http !== "idle"
        ? 3
        : state.tcp !== "idle"
          ? 2
          : state.dns !== "idle"
            ? 1
            : 0;
  const failed = doors.some(({ shut }) => shut);
  const phone = {
    title: state.http === 200 ? "Mở được" : failed ? "Web chết?" : "Mở web",
    state:
      state.http === 200
        ? "Thấy trang"
        : failed
          ? "Không vào được"
          : state.hostname
            ? "Đang tải"
            : "Chưa mở",
    tone:
      state.http === 200
        ? ("good" as const)
        : failed
          ? ("bad" as const)
          : ("quiet" as const),
  };
  const spots: readonly Point[] = narrow
    ? [
        [40, 108],
        [40, 150],
        [40, 240],
        [40, 334],
        [40, 418],
      ]
    : [
        [230, 266],
        [262, 266],
        [482, 266],
        [702, 266],
        [908, 266],
      ];
  const road: readonly Point[] = narrow
    ? [
        [40, 76],
        [40, 430],
      ]
    : [
        [180, 288],
        [940, 288],
      ];
  const walker = (
    <Mover at={spots[reached]!} from={spots[0]}>
      <g transform="scale(1.35)">
        <Person color={failed ? "var(--error)" : "var(--ink)"} />
      </g>
    </Mover>
  );
  const names = ["Cửa 1", "Cửa 2", "Cửa 3"];
  const terms = ["DNS", "TCP", "HTTP"];
  return (
    <>
      <path className="pic-pipe" d={line(road)} />
      <Spot id="browser">
        {narrow ? (
          <Phone x={6} y={6} w={378} h={74} who="Khách" {...phone} />
        ) : (
          <Phone x={14} y={56} w={178} h={236} who="Khách" {...phone} />
        )}
      </Spot>
      {doors.map((door, index) => {
        const [x, y, w, h] = narrow
          ? [82, TALL.doors[index]!, TALL.w, TALL.h]
          : [WIDE.doors[index]!, WIDE.top, WIDE.w, WIDE.h];
        const tx = narrow ? x + w + 18 : x + w / 2;
        const anchor = narrow ? "start" : "middle";
        const tried = door.answer !== null;
        const body = (
          <g>
            {!narrow && (
              <rect
                x={x - 8}
                y={WIDE.floor}
                width={w + 16}
                height={8}
                rx={4}
                fill="var(--ink)"
              />
            )}
            <DoorShape x={x} y={y} w={w} h={h} door={door} />
            <Words
              x={tx}
              y={narrow ? y + 20 : 30}
              size={18}
              weight={700}
              anchor={anchor}
            >
              {`${names[index]}: ${door.title.toLowerCase()}`}
            </Words>
            {tried ? (
              <Pill
                x={tx}
                y={narrow ? y + 34 : 42}
                text={door.answer!}
                tone={door.shut ? "bad" : "good"}
                anchor={anchor}
              />
            ) : (
              <Words x={tx} y={narrow ? y + 46 : 62} size={15} anchor={anchor}>
                chưa tới
              </Words>
            )}
            {tried && (
              <Words
                x={narrow ? 376 : x + w / 2}
                y={narrow ? y + 20 : 322}
                size={16}
                weight={700}
                anchor={narrow ? "end" : "middle"}
              >
                {terms[index]}
              </Words>
            )}
          </g>
        );
        return index === 0 ? (
          <Spot key={index} id="dns">
            {body}
          </Spot>
        ) : (
          <g key={index}>{body}</g>
        );
      })}
      <Spot id="server">
        <Machine
          x={narrow ? 82 : 944}
          y={narrow ? 384 : 84}
          w={narrow ? 302 : 130}
          h={narrow ? 60 : 208}
          name={narrow ? "Máy chủ web" : "Web"}
        >
          {state.http === 200 && (
            <g
              transform={narrow ? "translate(336 414)" : "translate(1009 206)"}
            >
              <rect
                x={narrow ? -30 : -42}
                y={narrow ? -20 : -50}
                width={narrow ? 60 : 84}
                height={narrow ? 40 : 104}
                rx={5}
                fill="var(--slip)"
                stroke="var(--slip-line)"
                strokeWidth={1.5}
              />
              <path
                d={
                  narrow
                    ? "M-20 -8h40M-20 3h28"
                    : "M-28 -30h56M-28 -12h40M-28 6h50M-28 24h30"
                }
                stroke="var(--slip-line)"
                strokeWidth={5}
                strokeLinecap="round"
              />
            </g>
          )}
        </Machine>
      </Spot>
      {walker}
    </>
  );
}
