import {
  Clock,
  Machine,
  Mover,
  Packet,
  Pill,
  Pipe,
  Slot,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { FIRST_RTO, type TcpState } from "./tcp-state";

type Box = readonly [x: number, y: number, w: number, h: number];

const LAYOUTS = {
  wide: {
    sender: [20, 50, 276, 226] as Box,
    receiver: [792, 50, 276, 226] as Box,
    data: [
      [296, 122],
      [792, 122],
    ] as Point[],
    acks: [
      [792, 236],
      [296, 236],
    ] as Point[],
    columns: 4,
    step: 64,
    row: 66,
    first: 92,
    packet: [54, 50] as const,
    ack: (index: number): Point => [350 + index * 92, 236],
    dataLabel: [544, 98] as Point,
    ackLabel: [544, 280] as Point,
    clock: [334, 180] as Point,
  },
  tall: {
    sender: [6, 6, 378, 104] as Box,
    receiver: [6, 326, 378, 104] as Box,
    data: [
      [100, 110],
      [100, 326],
    ] as Point[],
    acks: [
      [290, 326],
      [290, 110],
    ] as Point[],
    columns: 8,
    step: 45,
    row: 0,
    first: 72,
    packet: [38, 38] as const,
    ack: (index: number): Point => [290, 138 + index * 38],
    dataLabel: [84, 306] as Point,
    ackLabel: [304, 306] as Point,
    clock: [205, 150] as Point,
  },
};

const PAGE = 8;

export function TcpPicture({ moment, narrow }: PictureProps<TcpState>) {
  const { state, event } = moment;
  const place = narrow ? LAYOUTS.tall : LAYOUTS.wide;
  const [w, h] = place.packet;
  // Eight segments are on show. The window moves on once all are confirmed.
  const base =
    Math.floor((Math.min(state.una, Math.max(state.total, 1)) - 1) / PAGE) *
    PAGE;
  const numbers = Array.from({ length: PAGE }, (_, index) => base + index + 1);
  const slot = ([x, y, width]: Box, n: number): Point => {
    const index = n - base - 1;
    const { columns, step, row, first } = place;
    return [
      x + width / 2 + ((index % columns) - (columns - 1) / 2) * step,
      y + first + Math.floor(index / columns) * row,
    ];
  };
  const arrived = (n: number) => n < state.expected || state.held.includes(n);
  const [from, to] = place.data as [Point, Point];
  const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const flying =
    event?.type === "tcp.segment.sent" || event?.type === "tcp.segment.lost"
      ? Number(event.payload.n)
      : null;
  const lost = event?.type === "tcp.segment.lost";
  const road = state.linkUp ? "ok" : "cut";
  const waitsFor = state.una;
  const showAcks = state.connected && state.total > 0 && state.una > 1;
  const timed =
    state.timer !== null && (!state.linkUp || state.rto > FIRST_RTO);

  return (
    <>
      <Spot id="network">
        <Pipe points={place.data} state={road} />
        <Pipe points={place.acks} state={state.linkUp ? "idle" : "cut"} />
        <Words
          x={place.dataLabel[0]}
          y={place.dataLabel[1]}
          anchor={narrow ? "end" : "middle"}
        >
          {narrow ? "Gói đi" : "Gói dữ liệu"}
        </Words>
        <Words
          x={place.ackLabel[0]}
          y={place.ackLabel[1]}
          anchor={narrow ? "start" : "middle"}
        >
          {narrow ? "Nhắn về" : "Lời nhắn trả về"}
        </Words>
        {!state.linkUp && (
          <Pill
            x={narrow ? 195 : 700}
            y={narrow ? 204 : 164}
            text="Đứt mạng"
            tone="bad"
            anchor="middle"
            size={16}
          />
        )}
      </Spot>
      <Spot id="sender">
        <Machine
          x={place.sender[0]}
          y={place.sender[1]}
          w={place.sender[2]}
          h={place.sender[3]}
          name="Máy gửi"
          note={state.connected ? "giữ bản gốc" : "chưa nối"}
        >
          {numbers.map((n) => {
            const [x, y] = slot(place.sender, n);
            if (n > state.total)
              return <Slot key={n} x={x} y={y} w={w} h={h} />;
            const done = n < state.una;
            return (
              <g key={n} transform={`translate(${x} ${y})`}>
                {done ? (
                  <>
                    <rect
                      x={-w / 2}
                      y={-h / 2}
                      width={w}
                      height={h}
                      rx={6}
                      fill="none"
                      stroke="var(--good)"
                      strokeWidth={2}
                    />
                    <path
                      d="M-9 1L-2 8L10 -7"
                      fill="none"
                      stroke="var(--good)"
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                ) : (
                  <Packet text={String(n)} w={w} h={h} />
                )}
              </g>
            );
          })}
        </Machine>
      </Spot>
      <Spot id="receiver">
        <Machine
          x={place.receiver[0]}
          y={place.receiver[1]}
          w={place.receiver[2]}
          h={place.receiver[3]}
          name="Máy nhận"
          note={state.serverUp ? "khay xếp gói" : "đã tắt"}
          dead={!state.serverUp}
        >
          {numbers.map((n) => {
            const [x, y] = slot(place.receiver, n);
            return (
              <Slot
                key={n}
                x={x}
                y={y}
                w={w}
                h={h}
                missing={!arrived(n) && state.held.some((held) => held > n)}
              />
            );
          })}
        </Machine>
      </Spot>
      <Spot id="app">
        <Pill
          x={narrow ? 195 : 930}
          y={narrow ? 262 : 241}
          text={`Đã đọc: ${state.expected - 1} gói`}
          tone={narrow ? "plain" : "quiet"}
          anchor="middle"
          size={narrow ? 14 : 15}
        />
      </Spot>
      {showAcks &&
        Array.from(
          { length: Math.min(state.duplicates, 3) + 1 },
          (_, index) => (
            <Mover
              key={`${waitsFor}-${index}`}
              at={place.ack(index)}
              from={place.acks[0]}
            >
              <Pill
                x={0}
                y={-15}
                text={waitsFor > state.total ? "đủ rồi" : `chờ ${waitsFor}`}
                tone={state.duplicates ? "ink" : "plain"}
                anchor="middle"
                size={16}
              />
            </Mover>
          ),
        )}
      {numbers.map((n) => {
        const here = arrived(n);
        const travels = flying === n;
        if (!here && !travels) return null;
        const target = here ? slot(place.receiver, n) : middle;
        return (
          <Mover
            // A segment that is sent again leaves from the sender again.
            key={`${n}-${here || travels ? state.sent[n] : 0}`}
            at={
              !here && lost
                ? [target[0] + (narrow ? 0 : 18), target[1] + (narrow ? 0 : 26)]
                : target
            }
            from={slot(place.sender, n)}
            via={here ? [from, to] : [from]}
          >
            <Packet text={String(n)} w={w} h={h} lost={lost && !here} />
          </Mover>
        );
      })}
      {timed && (
        <g>
          <Clock
            x={place.clock[0]}
            y={place.clock[1]}
            r={20}
            part={Math.min(0.9, state.rto / 10)}
          />
          <Words
            x={place.clock[0] + (narrow ? 0 : 34)}
            y={place.clock[1] + (narrow ? 44 : 6)}
            weight={700}
            anchor={narrow ? "middle" : "start"}
          >
            {`Hẹn gửi lại: ${state.rto} giây`}
          </Words>
        </g>
      )}
    </>
  );
}
