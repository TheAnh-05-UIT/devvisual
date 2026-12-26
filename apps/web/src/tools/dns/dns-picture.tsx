import {
  Book,
  Clock,
  Machine,
  Mover,
  Packet,
  Person,
  Pill,
  Pipe,
  Spot,
  Strip,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { initialDns, ZONE, type DnsState } from "./dns-state";

type Box = readonly [x: number, y: number, w: number, h: number];

const LAYOUTS = {
  wide: {
    customer: [20, 34, 200, 108] as Box,
    resolver: [330, 14, 304, 150] as Box,
    authority: [812, 14, 260, 150] as Box,
    old: [330, 214, 240, 82] as Box,
    fresh: [622, 214, 240, 82] as Box,
    owner: [922, 208, 150, 92] as Box,
    ask: [
      [220, 88],
      [330, 88],
    ] as Point[],
    look: [
      [634, 88],
      [812, 88],
    ] as Point[],
    signs: [
      [682, 88],
      [762, 88],
    ] as Point[],
    direct: [
      [996, 208],
      [996, 164],
    ] as Point[],
    toOld: [
      [120, 142],
      [120, 255],
      [330, 255],
    ] as Point[],
    toFresh: [
      [120, 142],
      [120, 318],
      [742, 318],
      [742, 296],
    ] as Point[],
    ownToOld: [
      [996, 300],
      [996, 318],
      [450, 318],
      [450, 296],
    ] as Point[],
    ownToFresh: [
      [922, 255],
      [862, 255],
    ] as Point[],
  },
  tall: {
    customer: [14, 6, 176, 78] as Box,
    owner: [200, 6, 176, 78] as Box,
    resolver: [14, 116, 176, 178] as Box,
    authority: [200, 116, 176, 178] as Box,
    old: [30, 352, 160, 82] as Box,
    fresh: [200, 352, 160, 82] as Box,
    ask: [
      [130, 84],
      [130, 101],
    ] as Point[],
    look: [
      [98, 294],
      [98, 322],
      [292, 322],
      [292, 294],
    ] as Point[],
    signs: [
      [150, 322],
      [240, 322],
    ] as Point[],
    direct: [
      [260, 84],
      [260, 116],
    ] as Point[],
    toOld: [
      [14, 45],
      [5, 45],
      [5, 393],
      [30, 393],
    ] as Point[],
    toFresh: [
      [14, 45],
      [5, 45],
      [5, 444],
      [280, 444],
      [280, 434],
    ] as Point[],
    ownToOld: [
      [376, 45],
      [385, 45],
      [385, 444],
      [110, 444],
      [110, 434],
    ] as Point[],
    ownToFresh: [
      [376, 45],
      [385, 45],
      [385, 393],
      [360, 393],
    ] as Point[],
  },
};

const OLD = initialDns.records.www!.ip;
const short = (ip: string) => `.${ip.split(".")[3] ?? ip}`;
const said = (answer: string | null) =>
  answer === null
    ? "Đang hỏi"
    : answer.startsWith("203.")
      ? `Vào ${short(answer)}`
      : answer === "NXDOMAIN"
        ? "Không có tên"
        : "Không tra được";
const tone = (answer: string | null) =>
  answer === null ? "quiet" : answer.startsWith("203.") ? "good" : "bad";
const span = (seconds: number) =>
  seconds >= 3600
    ? `${Math.round(seconds / 3600)} giờ`
    : seconds >= 60
      ? `${Math.round(seconds / 60)} phút`
      : `${seconds} giây`;

export function DnsPicture({ moment, narrow }: PictureProps<DnsState>) {
  const { state, event } = moment;
  const place = narrow ? LAYOUTS.tall : LAYOUTS.wide;
  const { customer, owner } = state.heard;
  const published = state.records.www?.ip ?? OLD;
  const moved = published !== OLD;
  // Two machines are on show: the published one, and the one still visited.
  const oldIp =
    customer?.startsWith("203.") && customer !== published && moved
      ? customer
      : OLD;
  const notes = state.cache.filter(({ type }) => type !== "NS").slice(-2);
  const type = event?.type;
  const server = event?.payload.server;
  const asking: Point | null =
    type === "dns.query.sent" || type === "dns.cache.missed"
      ? place.ask[1]!
      : type === "dns.server.referred"
        ? place.signs[server === "root" ? 0 : 1]!
        : type === "dns.cache.stored" && event?.payload.type === "NS"
          ? place.signs[event.payload.name === "com." ? 0 : 1]!
          : type === "dns.server.answered" || type === "dns.server.silent"
            ? place.look.at(-1)!
            : null;
  const known = (name: string) =>
    state.cache.some((entry) => entry.type === "NS" && entry.name === name);
  const row = (box: Box, index: number): Point => [
    box[0] + (narrow ? 26 : 30),
    box[1] + (narrow ? 62 : 64) + index * (narrow ? 66 : 52),
  ];
  const visitor = (
    who: "customer" | "owner",
    ip: string | null,
    start: Point,
  ) => {
    if (!ip?.startsWith("203.") || (ip !== oldIp && ip !== published))
      return null;
    const fresh = moved && ip === published;
    const box = fresh ? place.fresh : place.old;
    const mine = who === "customer";
    const route = mine
      ? fresh
        ? place.toFresh
        : place.toOld
      : fresh
        ? place.ownToFresh
        : place.ownToOld;
    return (
      <Mover
        key={`${who}-${ip}`}
        at={[
          box[0] + box[2] - (mine ? (narrow ? 26 : 78) : narrow ? 64 : 30),
          box[1] + box[3] - (narrow ? 23 : 28),
        ]}
        from={start}
        via={route}
      >
        <g transform={narrow ? "scale(0.8)" : undefined}>
          <Person color={mine ? "var(--ink)" : "var(--pipe)"} />
        </g>
      </Mover>
    );
  };
  const phone = (
    id: string,
    [x, y, w, h]: Box,
    who: string,
    heard: string | null,
  ) => (
    <Spot id={id}>
      <rect x={x} y={y} width={w} height={h} rx={20} fill="var(--ink)" />
      <rect
        x={x + 6}
        y={y + 6}
        width={w - 12}
        height={h - 12}
        rx={14}
        fill="var(--box)"
      />
      <Words x={x + 20} y={y + (narrow ? 31 : 36)} size={18} weight={700}>
        {who}
      </Words>
      <Pill
        x={x + 16}
        y={y + h - (narrow ? 41 : 43)}
        text={heard === null && !asking ? "Chưa mở" : said(heard)}
        tone={tone(heard)}
      />
    </Spot>
  );
  return (
    <>
      <Pipe points={place.toOld} state="idle" />
      {moved && <Pipe points={place.toFresh} state="idle" />}
      {owner && moved && <Pipe points={place.ownToFresh} state="idle" />}
      <Pipe points={place.ask} />
      <Pipe points={place.look} state={state.authorityUp ? "ok" : "cut"} />
      {(owner || type === "dns.authority.queried") && (
        <Pipe points={place.direct} />
      )}
      {place.signs.map(([x, y], index) => (
        <g key={index}>
          {!narrow && (
            <path
              d={`M${x} ${y - 26}V${y}`}
              stroke="var(--pipe)"
              strokeWidth={5}
            />
          )}
          <Pill
            x={x}
            y={narrow ? y - 14 : y - 52}
            text={index ? ".com" : "gốc"}
            tone={known(index ? `${ZONE}.` : "com.") ? "ink" : "plain"}
            anchor="middle"
            size={14}
          />
        </g>
      ))}
      {phone("client", place.customer, "Khách", customer)}
      {(owner !== null || narrow || type === "dns.authority.queried") &&
        (narrow && owner === null && type !== "dns.authority.queried" ? null : (
          <g>{phone("owner", place.owner, "Bạn", owner)}</g>
        ))}
      <Spot id="resolver">
        <Book
          x={place.resolver[0]}
          y={place.resolver[1]}
          w={place.resolver[2]}
          h={place.resolver[3]}
          title={narrow ? "Sổ chép lại" : "Sổ chép của resolver"}
        >
          {!notes.length && (
            <Words
              x={place.resolver[0] + 30}
              y={place.resolver[1] + 74}
              tone="soft"
            >
              Chưa ghi gì
            </Words>
          )}
        </Book>
      </Spot>
      <Spot id="authority">
        <Book
          x={place.authority[0]}
          y={place.authority[1]}
          w={place.authority[2]}
          h={place.authority[3]}
          title="Sổ gốc"
          note={state.authorityUp ? "ns1" : "ns1 tắt"}
          dead={!state.authorityUp}
        >
          {Object.entries(state.records)
            .slice(-2)
            .map(([host, record], index) => {
              const [x, y] = row(place.authority, index);
              return (
                <g
                  key={`${host}-${record.ip}`}
                  transform={`translate(${x} ${y})`}
                >
                  <Strip
                    w={narrow ? 140 : 216}
                    text={`${host} → ${short(record.ip)}`}
                  >
                    {!narrow && (
                      <Words x={206} y={6} size={14} anchor="end" tone="slip">
                        {`nhớ ${span(record.ttl)}`}
                      </Words>
                    )}
                  </Strip>
                  {narrow && (
                    <Words x={2} y={36} size={14} tone="soft">
                      {`cho nhớ ${span(record.ttl)}`}
                    </Words>
                  )}
                </g>
              );
            })}
        </Book>
      </Spot>
      {notes.map((entry, index) => {
        const [x, y] = row(place.resolver, index);
        const host = entry.name.replace(`.${ZONE}.`, "");
        const left = entry.expires - state.clock;
        const old =
          (state.records[host]?.ip ?? null) !==
          (entry.type === "A" ? entry.value : null);
        return (
          <Mover
            key={`${entry.name}-${entry.expires}`}
            at={[x, y]}
            from={row(place.authority, 0)}
            via={[...place.look].reverse()}
          >
            <Strip
              w={narrow ? 140 : 138}
              text={`${host} → ${entry.type === "A" ? short(entry.value) : "không"}`}
            />
            <Clock
              x={narrow ? 14 : 162}
              y={narrow ? 33 : 0}
              r={narrow ? 9 : 14}
              part={Math.min(1, left / 300)}
            />
            <Words
              x={narrow ? 34 : 186}
              y={narrow ? 38 : 6}
              size={narrow ? 14 : 15}
              weight={600}
            >
              {`còn ${span(left)}${old && narrow ? ", cũ" : ""}`}
            </Words>
            {old && !narrow && (
              <Words x={30} y={36} size={14} weight={700}>
                bản cũ
              </Words>
            )}
          </Mover>
        );
      })}
      <Machine
        x={place.old[0]}
        y={place.old[1]}
        w={place.old[2]}
        h={place.old[3]}
        name={`Máy ${short(oldIp)}`}
      >
        <Words
          x={place.old[0] + 14}
          y={place.old[1] + 62}
          size={15}
          tone="soft"
        >
          {moved ? "máy cũ" : "đang dùng"}
        </Words>
      </Machine>
      {moved && (
        <Machine
          x={place.fresh[0]}
          y={place.fresh[1]}
          w={place.fresh[2]}
          h={place.fresh[3]}
          name={`Máy ${short(published)}`}
        >
          <Words
            x={place.fresh[0] + 14}
            y={place.fresh[1] + 62}
            size={15}
            tone="soft"
          >
            máy mới
          </Words>
        </Machine>
      )}
      {asking && (
        <Mover at={asking} from={place.ask[0]}>
          <Packet text="?" w={40} h={34} lost={type === "dns.server.silent"} />
        </Mover>
      )}
      {type !== "dns.query.sent" &&
        visitor("customer", customer, place.toOld[0]!)}
      {visitor("owner", owner, place.ownToFresh[0]!)}
    </>
  );
}
