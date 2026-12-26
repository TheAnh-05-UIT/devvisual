import {
  Machine,
  Mover,
  Phone,
  Pipe,
  Slip,
  Slot,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { primaryOf, type PostgresState } from "./postgres-state";

type Box = readonly [x: number, y: number, w: number, h: number];
type Name = "db1" | "db2" | "db3";

const LAYOUTS = {
  wide: {
    phone: [24, 32, 150, 266] as Box,
    db1: [366, 92, 224, 146] as Box,
    db2: [844, 12, 224, 146] as Box,
    db3: [844, 174, 224, 146] as Box,
    slot: 48,
    slip: 1,
    // Ways from the phone to whoever is the primary, around db1.
    app: {
      db1: [
        [174, 165],
        [366, 165],
      ],
      db2: [
        [174, 60],
        [844, 60],
      ],
      db3: [
        [174, 272],
        [844, 272],
      ],
    } as Record<Name, Point[]>,
    links: {
      "db1-db2": [
        [590, 140],
        [844, 85],
      ],
      "db1-db3": [
        [590, 190],
        [844, 247],
      ],
      "db2-db3": [
        [956, 158],
        [956, 174],
      ],
    } as Record<string, Point[]>,
    jam: [717, 170] as Point,
  },
  tall: {
    phone: [50, 6, 290, 80] as Box,
    db1: [80, 118, 230, 116] as Box,
    db2: [4, 316, 188, 116] as Box,
    db3: [198, 316, 188, 116] as Box,
    slot: 43,
    slip: 0.9,
    app: {
      db1: [
        [195, 86],
        [195, 118],
      ],
      db2: [
        [70, 86],
        [40, 122],
        [40, 316],
      ],
      db3: [
        [320, 86],
        [350, 122],
        [350, 316],
      ],
    } as Record<Name, Point[]>,
    links: {
      "db1-db2": [
        [150, 234],
        [98, 316],
      ],
      "db1-db3": [
        [240, 234],
        [292, 316],
      ],
      "db2-db3": [
        [192, 400],
        [198, 400],
      ],
    } as Record<string, Point[]>,
    jam: [195, 281] as Point,
  },
};

const VISIBLE = 4;

const between = (points: readonly Point[], part: number): Point => {
  const [a, b] = [points[0]!, points.at(-1)!];
  return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
};

export function PostgresPicture({
  moment,
  narrow,
}: PictureProps<PostgresState>) {
  const { state } = moment;
  const place = narrow ? LAYOUTS.tall : LAYOUTS.wide;
  const primary = primaryOf(state)?.name as Name | undefined;
  const newest = state.nextOrder - 1;
  const oldest = Math.max(1, newest - VISIBLE + 1);
  const saved = state.confirmed.includes(newest) || state.lost.includes(newest);

  const slotAt = (name: Name, order: number): Point => {
    const [x, y, w, h] = place[name];
    return [
      x + w / 2 + (order - oldest - (VISIBLE - 1) / 2) * place.slot,
      y + h - 38,
    ];
  };
  const link = (from: Name, to: Name): readonly Point[] =>
    place.links[`${from}-${to}`] ??
    [...place.links[`${to}-${from}`]!].reverse();
  const [px, py, pw, ph] = place.phone;

  return (
    <>
      {primary && <Pipe points={place.app[primary]} />}
      {!primary && <Pipe points={place.app.db1} state="cut" />}
      {state.instances.map(({ name, up }) =>
        primary && name !== primary ? (
          <Pipe
            key={name}
            points={link(primary, name as Name)}
            state={!up ? "cut" : state.lag ? "slow" : "ok"}
          />
        ) : null,
      )}
      {state.lag &&
        primary === "db1" &&
        // On a phone the slips stand on both sides of these words.
        (narrow ? ["Mạng", "nghẽn"] : ["Mạng nghẽn"]).map((text, index) => (
          <Words
            key={text}
            x={place.jam[0]}
            y={place.jam[1] + index * 19 - (narrow ? 10 : 0)}
            size={16}
            weight={700}
            anchor="middle"
            tone="bad"
          >
            {text}
          </Words>
        ))}
      <Spot id="app">
        <Phone
          x={px}
          y={py}
          w={pw}
          h={ph}
          title={`Đơn ${newest}`}
          state={saved ? "Đã lưu ✓" : "Đang lưu…"}
          tone={saved ? "good" : "quiet"}
        />
      </Spot>
      {state.instances.map(({ name, up, rows }) => {
        const [x, y, w, h] = place[name as Name];
        const main = name === primary;
        const older = rows.filter((order) => order < oldest).length;
        return (
          <Spot id={name} key={name}>
            <Machine
              x={x}
              y={y}
              w={w}
              h={h}
              name={name}
              main={main}
              dead={!up}
              tag={main ? "Máy chính" : undefined}
              note={!up ? "Mất điện" : "Dự phòng"}
            >
              {older > 0 && (
                <Words x={x + 14} y={y + h - 70} size={15} tone="soft">
                  {`và ${older} đơn cũ`}
                </Words>
              )}
              {Array.from({ length: VISIBLE }, (_, index) => {
                const order = oldest + index;
                const [sx, sy] = slotAt(name as Name, order);
                return (
                  <Slot
                    key={index}
                    x={sx}
                    y={sy}
                    w={42 * place.slip}
                    h={50 * place.slip}
                    missing={main && state.lost.includes(order)}
                  />
                );
              })}
            </Machine>
          </Spot>
        );
      })}
      {state.instances.flatMap(({ name, up, rows }) =>
        Array.from({ length: VISIBLE }, (_, index) => {
          const order = oldest + index;
          const held = rows.includes(order);
          const source = primary && primaryOf(state)!.rows.includes(order);
          // On a jammed line the copy is on its way and not yet there.
          const stuck = !held && up && source && state.lag && name !== primary;
          if (!held && !stuck) return null;
          const route =
            name === primary || !primary
              ? undefined
              : link(primary, name as Name);
          const from =
            name === primary
              ? ([px + pw / 2, py + ph / 2] as const)
              : route && slotAt(primary!, order);
          return (
            <Mover
              key={`${name}-${order}`}
              at={
                stuck
                  ? between(
                      route!,
                      narrow ? 0.5 : 0.55 - (newest - order) * 0.17,
                    )
                  : slotAt(name as Name, order)
              }
              from={from}
              via={
                name === primary
                  ? place.app[primary as Name]
                  : stuck
                    ? [route![0]!]
                    : route
                      ? [route.at(-1)!]
                      : []
              }
              faded={!up}
            >
              <Slip text={String(order)} size={place.slip} />
            </Mover>
          );
        }),
      )}
    </>
  );
}
