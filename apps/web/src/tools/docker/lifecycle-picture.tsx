import {
  Crate,
  Machine,
  Mover,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { placesOf } from "./container-places";
import { nodeId } from "./docker-scenes";
import type { DockerState } from "./docker-state";

const WIDE = {
  registry: [20, 96, 168, 100] as const,
  mould: [370, 146] as Point,
  road: [
    [188, 146],
    [268, 146],
  ] as Point[],
  belt: [
    [472, 214],
    [1072, 214],
  ] as Point[],
  slot: (index: number): Point => [558 + index * 142, 168],
  crate: [124, 80] as const,
};
const TALL = {
  registry: [6, 60, 112, 84] as const,
  mould: [268, 100] as Point,
  road: [
    [118, 100],
    [166, 100],
  ] as Point[],
  belt: [
    [268, 196],
    [268, 226],
  ] as Point[],
  slot: (index: number): Point => [
    101 + (index % 2) * 188,
    262 + Math.floor(index / 2) * 114,
  ],
  crate: [140, 60] as const,
};

export function LifecyclePicture({
  moment,
  narrow,
}: PictureProps<DockerState>) {
  const { state, event, run } = moment;
  const place = narrow ? TALL : WIDE;
  const hasImage = state.images.length > 0;
  const [mx, my] = place.mould;
  const [w, h] = place.crate;
  const taken = placesOf(state.containers);
  const refused =
    run?.result.status === "failed" &&
    run.command.startsWith("docker image rm");
  const clash =
    run?.result.status === "failed" &&
    run.command.startsWith("docker run") &&
    /--name (\S+)/u.exec(run.command)?.[1];
  const [rx, ry, rw, rh] = place.registry;
  const mw = narrow ? 204 : 204;
  const mh = narrow ? 128 : 150;
  return (
    <>
      <Pipe points={place.road} state={hasImage ? "ok" : "idle"} />
      <Pipe points={place.belt} />
      <Spot id="registry">
        <Machine x={rx} y={ry} w={rw} h={rh} name="Kho">
          <Words x={rx + 15} y={ry + 64} size={15} tone="soft">
            {narrow ? "trên mạng" : "chung trên mạng"}
          </Words>
        </Machine>
      </Spot>
      <Spot id="image">
        <Words
          x={mx}
          y={my - mh / 2 - 14}
          size={18}
          weight={700}
          anchor="middle"
        >
          {hasImage ? "Khuôn busybox" : "Chưa có khuôn"}
        </Words>
        {hasImage ? (
          <Mover
            at={[mx, my]}
            from={
              event?.type === "docker.image.pulled" ? [rx + rw, my] : undefined
            }
          >
            <rect
              x={-mw / 2}
              y={-mh / 2}
              width={mw}
              height={mh}
              rx={12}
              fill="var(--ink)"
            />
            <rect
              x={-w / 2 - 10}
              y={-h / 2 - 10}
              width={w + 20}
              height={h + 20}
              rx={8}
              fill="var(--stage)"
            />
            <rect
              x={-w / 2}
              y={-h / 2}
              width={w}
              height={h}
              rx={5}
              fill="none"
              stroke="var(--pipe)"
              strokeWidth={3}
              strokeDasharray="8 6"
            />
            {[0.12, 0.26, 0.74, 0.88].map((part) => (
              <path
                key={part}
                d={`M${-w / 2 + w * part} ${-h / 2 + 8}V${h / 2 - 8}`}
                stroke="var(--pipe)"
                strokeWidth={3}
              />
            ))}
          </Mover>
        ) : (
          <rect
            x={mx - mw / 2}
            y={my - mh / 2}
            width={mw}
            height={mh}
            rx={12}
            className="pic-slot pic-slot-strong"
          />
        )}
        {refused && (
          <Pill
            x={narrow ? 384 : mx}
            y={my + mh / 2 + (narrow ? -15 : 12)}
            text="Không xóa được, còn hộp dùng"
            tone="bad"
            anchor={narrow ? "end" : "middle"}
            size={narrow ? 14 : 16}
          />
        )}
      </Spot>
      {[0, 1, 2, 3].map((index) => {
        const [x, y] = place.slot(index);
        return (
          <rect
            key={index}
            x={x - w / 2}
            y={y - h / 2}
            width={w}
            height={h}
            rx={6}
            className="pic-slot pic-slot-strong"
          />
        );
      })}
      {state.containers.map((container) => {
        const [x, y] = place.slot(taken.indexOf(container.id));
        const off = container.status === "exited";
        return (
          <Spot key={container.id} id={nodeId(container)}>
            <Mover
              at={[x, y]}
              from={[mx, my]}
              via={narrow ? place.belt : [[mx + 102, 168]]}
            >
              <Crate
                w={w}
                h={h}
                label={
                  container.name.length > 9
                    ? `${container.name.slice(0, 8)}…`
                    : container.name
                }
                state={
                  container.status === "running"
                    ? "on"
                    : off
                      ? "off"
                      : "waiting"
                }
              />
              <circle
                cx={w / 2 - 12}
                cy={-h / 2 + 12}
                r={7}
                fill={
                  container.status === "running"
                    ? "var(--lamp)"
                    : "var(--ink-soft)"
                }
                stroke="var(--box)"
                strokeWidth={2.5}
              />
              <Words
                x={0}
                y={h / 2 + (narrow ? 21 : 34)}
                size={15}
                weight={600}
                anchor="middle"
              >
                {`${container.id}, ${
                  container.status === "running"
                    ? "đang chạy"
                    : off
                      ? "đã dừng"
                      : "vừa đúc"
                }`}
              </Words>
              {clash === container.name && (
                <Pill
                  x={0}
                  y={-h / 2 - (narrow ? 20 : 38)}
                  text="Đang giữ tên này"
                  tone="bad"
                  anchor="middle"
                  size={14}
                />
              )}
            </Mover>
          </Spot>
        );
      })}
    </>
  );
}
