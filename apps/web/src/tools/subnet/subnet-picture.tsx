import {
  Machine,
  Mover,
  Packet,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import {
  BASE,
  HOSTS,
  isHost,
  networkOf,
  sizeOf,
  type HostId,
  type SubnetState,
} from "./subnet-state";

type Box = readonly [x: number, y: number, w: number, h: number];

const LAYOUTS = {
  wide: {
    web: [20, 22, 168, 88] as Box,
    cache: [20, 222, 168, 88] as Box,
    router: [316, 118, 150, 96] as Box,
    db: [530, 118, 130, 96] as Box,
    ports: { web: [188, 66], cache: [188, 266], db: [530, 166] },
    joint: [252, 166] as Point,
    left: [316, 166] as Point,
    right: [466, 166] as Point,
    app: [
      [
        [188, 66],
        [252, 66],
        [252, 266],
        [188, 266],
      ],
      [
        [252, 166],
        [316, 166],
      ],
    ] as Point[][],
    note: [276, 62] as Point,
    grid: [704, 32, 92, 68] as Box,
  },
  tall: {
    web: [6, 6, 118, 76] as Box,
    cache: [134, 6, 118, 76] as Box,
    router: [266, 6, 118, 76] as Box,
    db: [266, 124, 118, 76] as Box,
    ports: { web: [65, 82], cache: [193, 82], db: [345, 124] },
    joint: [240, 104] as Point,
    left: [292, 82] as Point,
    right: [345, 82] as Point,
    app: [
      [
        [65, 82],
        [65, 104],
        [292, 104],
        [292, 82],
      ],
      [
        [193, 82],
        [193, 104],
      ],
    ] as Point[][],
    note: [8, 144] as Point,
    grid: [9, 232, 93, 52] as Box,
  },
};

const COLORS = [
  "var(--crate)",
  "var(--crate-2)",
  "var(--crate-3)",
  "var(--slip)",
  "var(--off)",
];

export function SubnetPicture({ moment, narrow }: PictureProps<SubnetState>) {
  const { state, event } = moment;
  const place = narrow ? LAYOUTS.tall : LAYOUTS.wide;
  const [gx, gy, cw, ch] = place.grid;
  const payload = event?.payload ?? {};
  const speaker: HostId = isHost(payload.from)
    ? payload.from
    : isHost(payload.host)
      ? payload.host
      : "web";
  const cell = (offset: number): Point => {
    const index = Math.floor(offset / 16);
    return [gx + (index % 4) * cw, gy + Math.floor(index / 4) * ch];
  };
  const area = (network: number, prefix: number) => {
    const first = Math.max(0, network - BASE);
    const size = Math.min(256 - first, Math.max(16, sizeOf(prefix)));
    const [x, y] = cell(first);
    return size >= 64
      ? { x, y, width: cw * 4, height: (size / 64) * ch }
      : { x, y, width: (size / 16) * cw, height: ch };
  };
  const mind = state.hosts[speaker];
  const believed = area(networkOf(mind.address, mind.prefix), mind.prefix);
  const home = state.subnets.find(({ name }) => name === mind.segment)!;
  const wrong = mind.prefix !== home.prefix;

  // Where the last call stands.
  const from = isHost(payload.from) ? payload.from : null;
  const to = isHost(payload.to) ? payload.to : null;
  const port = (id: HostId) => place.ports[id] as unknown as Point;
  const type = event?.type;
  const turn = (id: HostId): Point =>
    narrow ? [port(id)[0], place.joint[1]] : [place.joint[0], port(id)[1]];
  const route = (a: HostId, b: HostId): Point[] =>
    a === "db"
      ? [
          port("db"),
          place.right,
          place.left,
          ...(narrow ? [turnRight] : []),
          place.joint,
          turn(b),
          port(b),
        ]
      : b === "db"
        ? [
            port(a),
            turn(a),
            place.joint,
            ...(narrow ? [turnRight] : []),
            place.left,
            place.right,
            port("db"),
          ]
        : [port(a), turn(a), turn(b), port(b)];
  const turnRight: Point = [place.left[0], place.joint[1]];
  const stuck =
    type === "subnet.arp.unanswered" || type === "subnet.route.missing";
  let packet: Point | null = null;
  let via: Point[] = [];
  if (from && to) {
    if (type === "subnet.packet.delivered") {
      const path = route(from, to);
      packet = path.at(-1)!;
      via = path.slice(0, -1);
    } else if (type === "subnet.arp.unanswered") {
      packet = from === "db" ? place.right : place.joint;
      via = from === "db" ? [port("db")] : [port(from), turn(from)];
    } else if (type === "subnet.reply.received") packet = port(from);
    else packet = port(from);
  }
  // It rests on the cable, next to the machine, and never covers a name.
  if (packet && !stuck) {
    const near = packet[0] === port("db")[0];
    packet = narrow
      ? [packet[0], place.joint[1]]
      : [packet[0] + (near ? -25 : 25), packet[1]];
  }
  const callee = to ? `.${state.hosts[to].address - BASE}` : "";
  return (
    <>
      {place.app.map((points, index) => (
        <Pipe key={index} points={points} />
      ))}
      <Pipe points={[place.right, port("db")]} />
      {HOSTS.map((id) => {
        const [x, y, w, h] = place[id];
        const host = state.hosts[id];
        const odd =
          host.prefix !==
          state.subnets.find(({ name }) => name === host.segment)!.prefix;
        return (
          <Spot key={id} id={id}>
            <Machine x={x} y={y} w={w} h={h} name={id} main={id === speaker}>
              <Words x={x + 15} y={y + 64} size={19} weight={700}>
                {`.${host.address - BASE}`}
                <tspan
                  dx={6}
                  fontWeight={600}
                  className={odd ? "pic-changed" : undefined}
                >
                  {`/${host.prefix}`}
                </tspan>
              </Words>
            </Machine>
          </Spot>
        );
      })}
      <Spot id="router">
        <Machine
          x={place.router[0]}
          y={place.router[1]}
          w={place.router[2]}
          h={place.router[3]}
          name="Router"
        >
          <Words
            x={place.router[0] + 15}
            y={place.router[1] + 64}
            size={15}
            tone="soft"
          >
            nối 2 dây
          </Words>
        </Machine>
      </Spot>

      {Array.from({ length: 16 }, (_, index) => {
        const [x, y] = cell(index * 16);
        return (
          <g key={index}>
            <rect
              x={x + 2}
              y={y + 2}
              width={cw - 4}
              height={ch - 4}
              rx={7}
              fill="var(--box)"
              opacity={0.55}
            />
          </g>
        );
      })}
      {state.subnets.map((item, index) => {
        const { x, y, width, height } = area(item.network, item.prefix);
        const used = HOSTS.some((id) => state.hosts[id].segment === item.name);
        const block = (
          <g>
            <rect
              x={x + 2}
              y={y + 2}
              width={width - 4}
              height={height - 4}
              rx={7}
              fill={COLORS[index % COLORS.length]}
            />
            <Words
              x={x + width - 10}
              y={y + height - 11}
              size={15}
              weight={700}
              anchor="end"
              tone={
                COLORS[index % COLORS.length] === "var(--slip)" ? "slip" : "ink"
              }
            >
              {used ? `mạng ${item.name}` : item.name}
            </Words>
          </g>
        );
        return used ? (
          <g key={item.name}>{block}</g>
        ) : (
          <Spot key={item.name} id={`subnet-${item.name}`}>
            {block}
          </Spot>
        );
      })}
      {HOSTS.map((id) => {
        const [x, y] = cell(state.hosts[id].address - BASE);
        return (
          <Pill
            key={id}
            x={x + cw / 2}
            y={y + (ch - 29) / 2}
            text={id}
            tone={id === speaker ? "ink" : "plain"}
            anchor="middle"
          />
        );
      })}
      <rect
        className="pic-reach"
        x={believed.x - 5}
        y={believed.y - 5}
        width={believed.width + 10}
        height={believed.height + 10}
        rx={12}
        data-wrong={wrong || undefined}
      />
      <Words x={gx} y={gy - 12} size={15} weight={700}>
        {`Vùng ${speaker} coi là hàng xóm`}
      </Words>
      {packet && (
        <Mover at={packet} from={packet} via={via}>
          <Packet
            text={type === "subnet.reply.received" ? "✓" : stuck ? "?" : callee}
            w={46}
            h={36}
            lost={stuck}
          />
        </Mover>
      )}
      {stuck && (
        <Pill
          x={place.note[0]}
          y={place.note[1]}
          text={
            type === "subnet.arp.unanswered"
              ? `Ai giữ ${callee}? Im lặng`
              : "Không có lối ra"
          }
          tone="bad"
          size={narrow ? 15 : 16}
        />
      )}
      {type === "subnet.reply.received" && (
        <Pill
          x={place.note[0]}
          y={place.note[1]}
          text={`${to ?? ""} đã trả lời`}
          tone="good"
          size={narrow ? 15 : 16}
        />
      )}
    </>
  );
}
