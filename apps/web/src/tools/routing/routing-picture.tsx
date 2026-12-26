import {
  Machine,
  Mover,
  Packet,
  Pill,
  Pipe,
  Spot,
  Strip,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { inLan, PRINTER, type RoutingState } from "./routing-state";

type Box = readonly [x: number, y: number, w: number, h: number];

const LAYOUTS = {
  wide: {
    laptop: [20, 20, 312, 176] as Box,
    printer: [20, 240, 312, 74] as Box,
    router: [470, 20, 250, 176] as Box,
    server: [908, 52, 164, 112] as Box,
    air: [
      [332, 108],
      [470, 108],
    ] as Point[],
    street: [
      [720, 108],
      [908, 108],
    ] as Point[],
    home: [
      [176, 196],
      [176, 240],
    ] as Point[],
    cloud: [814, 108] as Point,
    wifi: [401, 78] as Point,
    outcome: [470, 262] as Point,
  },
  tall: {
    laptop: [6, 6, 378, 134] as Box,
    printer: [244, 184, 140, 72] as Box,
    router: [6, 184, 212, 122] as Box,
    server: [6, 392, 212, 58] as Box,
    air: [
      [112, 140],
      [112, 184],
    ] as Point[],
    street: [
      [112, 306],
      [112, 392],
    ] as Point[],
    home: [
      [314, 140],
      [314, 184],
    ] as Point[],
    cloud: [112, 349] as Point,
    wifi: [60, 172] as Point,
    outcome: [234, 336] as Point,
  },
};

function Wifi({ at: [x, y] }: { at: Point }) {
  return (
    <g fill="none" stroke="var(--ink)" strokeWidth={5} strokeLinecap="round">
      <path d={`M${x - 20} ${y - 9}A28 28 0 0 1 ${x + 20} ${y - 9}`} />
      <path d={`M${x - 11} ${y}A16 16 0 0 1 ${x + 11} ${y}`} />
      <circle cx={x} cy={y + 9} r={2} />
    </g>
  );
}

export function RoutingPicture({ moment, narrow }: PictureProps<RoutingState>) {
  const { state, event } = moment;
  const place = narrow ? LAYOUTS.tall : LAYOUTS.wide;
  const [lx, ly, lw] = place.laptop;
  const [rx, ry, rw] = place.router;
  const type = event?.type;
  const local = state.target !== null && inLan(state.target);
  const blocked = state.firewall === "DROP";
  const rows: Point[] = [
    [lx + 16, ly + 72],
    [lx + 16, ly + (narrow ? 110 : 120)],
  ];
  const width = lw - 32;
  const inLaptop: Point = narrow
    ? [lx + lw - 34, rows[local ? 0 : 1]![1]]
    : [lx + lw - 46, rows[local ? 0 : 1]![1]];
  const inRouter: Point = [rx + rw - 36, ry + (narrow ? 100 : 148)];
  const mouth: Point = narrow
    ? inLaptop
    : local
      ? [place.home[0]![0], 218]
      : [350, 108];
  const inPrinter: Point = narrow
    ? [place.home[0]![0], 162]
    : [place.printer[0] + place.printer[2] - 34, place.printer[1] + 48];
  const inServer: Point = [
    place.server[0] + place.server[2] - 34,
    place.server[1] + place.server[3] - 26,
  ];
  const lost = state.last === "lost";
  const [spot, via]: [Point, Point[]] =
    type === "routing.packet.forwarded" || type === "routing.nat.created"
      ? [inRouter, place.air]
      : type === "routing.packet.dropped"
        ? [
            narrow
              ? [place.street[0]![0], place.street[0]![1] - 4]
              : [place.street[0]![0] - 6, place.street[0]![1]],
            [],
          ]
        : type === "routing.packet.arrived"
          ? [inServer, place.street]
          : type === "routing.reply.returned"
            ? [inRouter, [...place.street].reverse()]
            : type === "routing.packet.delivered"
              ? [inPrinter, place.home]
              : type === "routing.arp.failed"
                ? [place.home[1]!, [place.home[0]!]]
                : type === "routing.reply.received"
                  ? [mouth, [...(local ? place.home : place.air)].reverse()]
                  : [state.last === "lost" ? inLaptop : mouth, []];
  const table = (index: number, text: string, goal: string) => (
    <g transform={`translate(${rows[index]![0]} ${rows[index]![1]})`}>
      <Strip w={width} h={narrow ? 32 : 38} text={text}>
        <Words
          x={narrow ? 176 : 142}
          y={6}
          weight={600}
          tone="slip"
        >{`→ ${goal}`}</Words>
      </Strip>
    </g>
  );
  return (
    <>
      <Pipe points={place.home} />
      <Pipe points={place.air} />
      <Pipe points={place.street} state={blocked ? "idle" : "ok"} />
      <Spot id="laptop">
        <Machine
          x={lx}
          y={ly}
          w={lw}
          h={place.laptop[3]}
          name="Máy của bạn"
          note="tờ chỉ đường"
        >
          {table(0, "Trong nhà", "đi thẳng")}
          {state.defaultRoute ? (
            table(1, "Nơi khác", "đưa router")
          ) : (
            <g>
              <rect
                x={rows[1]![0]}
                y={rows[1]![1] - (narrow ? 16 : 19)}
                width={width}
                height={narrow ? 32 : 38}
                rx={6}
                className="pic-slot"
                data-missing
              />
              <Words
                x={rows[1]![0] + 11}
                y={rows[1]![1] + 6}
                weight={700}
                tone="bad"
              >
                Nơi khác → ?
              </Words>
            </g>
          )}
        </Machine>
      </Spot>
      <Spot id="printer">
        <Machine
          x={place.printer[0]}
          y={place.printer[1]}
          w={place.printer[2]}
          h={place.printer[3]}
          name="Máy in"
        >
          <Words
            x={place.printer[0] + 15}
            y={place.printer[1] + 58}
            size={15}
            tone="soft"
          >
            {`trong nhà, .${PRINTER.split(".")[3]}`}
          </Words>
        </Machine>
      </Spot>
      <Spot id="router">
        <Machine
          x={rx}
          y={ry}
          w={rw}
          h={place.router[3]}
          name="Router"
          tag={blocked ? (narrow ? "chặn" : "đang chặn") : undefined}
          bad={blocked}
        >
          <g transform={`translate(${rx + 14} ${ry + (narrow ? 66 : 72)})`}>
            <Strip
              w={rw - 28}
              h={narrow ? 30 : 38}
              text="Nơi khác → nhà mạng"
              size={narrow ? 15 : 16}
            />
          </g>
          <Words
            x={rx + 16}
            y={ry + (narrow ? 104 : 124)}
            size={narrow ? 14 : 15}
            tone="soft"
          >
            {state.nat
              ? "đổi tên người gửi"
              : narrow
                ? "cửa ra"
                : "cửa ra duy nhất"}
          </Words>
          {state.nat && !narrow && (
            <Words x={rx + 16} y={ry + 148} size={15} weight={600}>
              .10 → 198.51.100.7
            </Words>
          )}
        </Machine>
      </Spot>
      <Wifi at={place.wifi} />
      <Spot id="internet">
        <path
          transform={`translate(${place.cloud[0]} ${place.cloud[1]})${narrow ? " scale(.82)" : ""}`}
          d="M-50 26A22 22 0 0 1 -46 -17A32 32 0 0 1 12 -30A24 24 0 0 1 48 -9A18 18 0 0 1 46 26Z"
          fill="var(--box)"
        />
        <Words
          x={place.cloud[0]}
          y={place.cloud[1] + 9}
          size={narrow ? 15 : 16}
          weight={700}
          anchor="middle"
        >
          Internet
        </Words>
      </Spot>
      <Spot id="server">
        <Machine
          x={place.server[0]}
          y={place.server[1]}
          w={place.server[2]}
          h={place.server[3]}
          name="Máy chủ"
        >
          {!narrow && (
            <Words
              x={place.server[0] + 15}
              y={place.server[1] + 64}
              size={15}
              tone="soft"
            >
              ở xa
            </Words>
          )}
        </Machine>
      </Spot>
      {blocked && (
        <path
          d={
            narrow
              ? `M${place.street[0]![0] - 36} ${place.street[0]![1] + 14}h72`
              : `M${place.street[0]![0] + 16} ${place.street[0]![1] - 38}v76`
          }
          stroke="var(--error)"
          strokeWidth={10}
          strokeLinecap="round"
        />
      )}
      {state.target && (
        <Mover at={spot} from={mouth} via={via}>
          <Packet
            text={
              state.last === "ok" || type === "routing.reply.returned"
                ? "✓"
                : "?"
            }
            w={46}
            h={34}
            lost={lost}
          />
        </Mover>
      )}
      {state.last && (
        <Pill
          x={place.outcome[0]}
          y={place.outcome[1]}
          text={
            state.last === "ok"
              ? "Có trả lời"
              : type === "routing.packet.dropped"
                ? narrow
                  ? "Chờ mãi"
                  : "Không ai trả lời, chờ mãi"
                : type === "routing.arp.failed"
                  ? "Không có máy đó"
                  : narrow
                    ? "Không có lối"
                    : "Báo lỗi ngay: không có lối đi"
          }
          tone={state.last === "ok" ? "good" : "bad"}
          size={narrow ? 15 : 17}
        />
      )}
    </>
  );
}
