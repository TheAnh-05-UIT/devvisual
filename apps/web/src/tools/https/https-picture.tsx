import {
  Certificate,
  Crate,
  Disk,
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
import { isSkipped, type HttpsState } from "./https-state";

type Box = readonly [x: number, y: number, w: number, h: number];

const LAYOUTS = {
  wide: {
    browser: [20, 34, 280, 250] as Box,
    nginx: [424, 16, 330, 300] as Box,
    disk: [448, 184, 282, 120] as Box,
    shown: [160, 146] as Point,
    hand: [650, 110] as Point,
    file: [650, 250] as Point,
    front: [
      [424, 110],
      [300, 110],
    ] as Point[],
    lift: [
      [590, 250],
      [590, 110],
    ] as Point[],
    back: (index: number): Point[] => [
      [754, 166],
      [812, 166],
      [812, 60 + index * 106],
      [870, 60 + index * 106],
    ],
    crate: (index: number): Point => [946, 60 + index * 106],
    size: [152, 66] as const,
    note: (index: number): Point => [946, 60 + index * 106 + 50],
  },
  tall: {
    browser: [6, 6, 378, 116] as Box,
    nginx: [6, 160, 378, 184] as Box,
    disk: [196, 200, 176, 134] as Box,
    shown: [304, 64] as Point,
    hand: [100, 272] as Point,
    file: [284, 288] as Point,
    front: [
      [100, 160],
      [100, 122],
    ] as Point[],
    lift: [] as Point[],
    back: (index: number): Point[] => [
      [195, 344],
      [195, 362],
      [70 + index * 125, 362],
      [70 + index * 125, 382],
    ],
    crate: (index: number): Point => [70 + index * 125, 402],
    size: [112, 40] as const,
    note: (index: number): Point => [70 + index * 125, 440],
  },
};

export function HttpsPicture({ moment, narrow }: PictureProps<HttpsState>) {
  const { state, event } = moment;
  const place = narrow ? LAYOUTS.tall : LAYOUTS.wide;
  const [bx, by, bw, bh] = place.browser;
  const type = event?.type;
  const inspecting =
    type === "https.tls.certificate" ||
    state.tls === "rejected" ||
    (state.tls === "secure" && state.answer === null);
  const refused = state.tls === "rejected";
  const failed = refused || state.answer?.startsWith("502");
  const target =
    type === "https.backend.tried" ||
    type === "https.backend.answered" ||
    type === "https.backend.failed"
      ? state.backends.findIndex(({ name }) => name === event!.payload.name)
      : -1;
  const [hx, hy] = place.hand;
  const door: Point = [
    place.nginx[0] + (narrow ? 40 : 34),
    place.nginx[1] + (narrow ? 24 : 150),
  ];
  const request: { at: Point; via: Point[] } | null =
    target >= 0
      ? {
          at: place.back(target).at(narrow ? 2 : 3)!,
          via: place.back(target).slice(0, narrow ? 2 : 3),
        }
      : type === "https.request.sent" || type === "https.tls.finished"
        ? { at: place.front[0]!, via: [] }
        : null;
  const status = refused
    ? "Không an toàn"
    : state.answer
      ? state.answer.startsWith("200")
        ? "Thấy trang web"
        : state.answer.startsWith("301")
          ? "Bị chuyển hướng"
          : "Lỗi 502"
      : state.tls === "none"
        ? "Chưa mở"
        : "Đang xem thẻ";
  return (
    <>
      <Pipe points={place.front} state={refused ? "cut" : "ok"} />
      {state.backends.map((backend, index) => (
        <Pipe
          key={backend.name}
          points={place.back(index)}
          state={
            !backend.up || isSkipped(state, backend)
              ? "cut"
              : target === index
                ? "ok"
                : "idle"
          }
        />
      ))}
      <Spot id="client">
        <rect
          className="pic-shade"
          x={bx + 5}
          y={by + 6}
          width={bw}
          height={bh}
          rx={14}
        />
        <rect
          x={bx}
          y={by}
          width={bw}
          height={bh}
          rx={14}
          fill="var(--box)"
          stroke={failed ? "var(--error)" : "none"}
          strokeWidth={4}
        />
        <path
          d={`M${bx} ${by + 40}V${by + 14}A14 14 0 0 1 ${bx + 14} ${by}H${bx + bw - 14}A14 14 0 0 1 ${bx + bw} ${by + 14}V${by + 40}Z`}
          fill={failed ? "var(--error)" : "var(--ink)"}
        />
        <Words x={bx + 18} y={by + 27} size={18} weight={700} tone="paper">
          shop.test
        </Words>
        <Pill
          x={narrow ? bx + 14 : bx + bw / 2}
          y={narrow ? by + 62 : by + bh - 52}
          text={status}
          tone={
            failed ? "bad" : state.answer?.startsWith("200") ? "good" : "quiet"
          }
          anchor={narrow ? "start" : "middle"}
          size={narrow ? 16 : 18}
        />
        {!inspecting && state.answer?.startsWith("200") && (
          <path
            d={
              narrow
                ? "M262 66h96M262 84h62M262 102h80"
                : `M${bx + 50} ${by + 76}h180M${bx + 50} ${by + 104}h120M${bx + 50} ${by + 132}h150M${bx + 50} ${by + 160}h90`
            }
            stroke="var(--off)"
            strokeWidth={narrow ? 9 : 12}
            strokeLinecap="round"
          />
        )}
      </Spot>
      <Spot id="nginx">
        <Machine
          x={place.nginx[0]}
          y={place.nginx[1]}
          w={place.nginx[2]}
          h={place.nginx[3]}
          name="nginx"
          note={narrow ? undefined : "đứng trước web"}
        >
          <Words
            x={place.nginx[0] + (narrow ? 14 : 22)}
            y={narrow ? 224 : 100}
            weight={700}
          >
            {narrow ? "Cầm trên tay" : "Đang cầm"}
          </Words>
          {!narrow && (
            <Words x={place.nginx[0] + 22} y={122} weight={700}>
              trên tay
            </Words>
          )}
          <Disk
            x={place.disk[0]}
            y={place.disk[1]}
            w={place.disk[2]}
            h={place.disk[3]}
            name={narrow ? "" : "Trên đĩa"}
          />
          {narrow && (
            <Words
              x={place.disk[0] + place.disk[2] / 2}
              y={place.disk[1] + 19}
              weight={700}
              anchor="middle"
            >
              Trên đĩa
            </Words>
          )}
          <Mover
            key={`file-${state.certificateFile}`}
            at={place.file}
            from={
              type === "https.certificate.renewed"
                ? [place.file[0], place.file[1] - 60]
                : undefined
            }
          >
            <Certificate valid={state.certificateFile === "valid"} />
          </Mover>
          <Mover
            key={`hand-${state.certificate}`}
            at={[hx, hy]}
            from={type === "https.nginx.reloaded" ? place.file : undefined}
            via={place.lift}
          >
            <Certificate valid={state.certificate === "valid"} />
          </Mover>
        </Machine>
      </Spot>
      {state.backends.map((backend, index) => {
        const [x, y] = place.crate(index);
        const [w, h] = place.size;
        const skipped = isSkipped(state, backend);
        const [nx, ny] = place.note(index);
        return (
          <Spot key={backend.name} id={backend.name}>
            <g transform={`translate(${x} ${y})`}>
              <Crate
                w={w}
                h={h}
                label={backend.name}
                state={!backend.up ? "off" : skipped ? "waiting" : "on"}
              />
            </g>
            <Words x={nx} y={ny} size={14} weight={600} anchor="middle">
              {!backend.up
                ? "đã tắt"
                : skipped
                  ? `bị bỏ qua ${backend.skippedUntil - state.clock}s`
                  : `phục vụ ${backend.served} lượt`}
            </Words>
          </Spot>
        );
      })}
      {inspecting && (
        <Mover
          key="shown"
          at={place.shown}
          from={place.hand}
          via={narrow ? [place.front[0]!, place.front[1]!] : place.front}
        >
          <Certificate valid={state.certificate === "valid"} />
        </Mover>
      )}
      {request && (
        <Mover at={request.at} from={door} via={request.via}>
          <Packet
            text="GET"
            w={56}
            h={36}
            lost={type === "https.backend.failed"}
          />
        </Mover>
      )}
    </>
  );
}
