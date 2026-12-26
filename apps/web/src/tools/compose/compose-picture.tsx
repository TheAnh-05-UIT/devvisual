import {
  Crate,
  Disk,
  Machine,
  Mover,
  Packet,
  Phone,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { serviceId } from "./compose-scene";
import { findService, isUp, type ComposeState } from "./compose-state";

const ORDER = ["db", "api", "web"] as const;
const TEXT = {
  none: "chưa tạo",
  created: "đứng chờ",
  running: "đang chạy",
  healthy: "khỏe",
  unhealthy: "không khỏe",
  completed: "xong việc",
  crashed: "đã chết",
  stopped: "đã tắt",
} as const;

/** Red, yellow and green. Only one of them is lit. */
function Light({ color }: { color: "bad" | "warn" | "good" | null }) {
  const lamps = [
    ["bad", "var(--error)"],
    ["warn", "var(--slip)"],
    ["good", "var(--lamp)"],
  ] as const;
  return (
    <g>
      <rect
        x={-19}
        y={-48}
        width={38}
        height={96}
        rx={12}
        fill="var(--slip-ink)"
        stroke="var(--box)"
        strokeWidth={2}
      />
      {lamps.map(([name, fill], index) => (
        <circle
          key={name}
          cx={0}
          cy={-30 + index * 30}
          r={11.5}
          fill={color === name ? fill : "#8a93a3"}
          opacity={color === name ? 1 : 0.45}
        />
      ))}
    </g>
  );
}

/** Three services in the order they start: db, api, web. */
export function ComposePicture({ moment, narrow }: PictureProps<ComposeState>) {
  const { state, event } = moment;
  const w = narrow ? 156 : 190;
  const h = narrow ? 84 : 118;
  const center = (index: number): Point =>
    narrow ? [138, 62 + index * 146] : [160 + index * 312, 138];
  const status = (name: string) => state.containers[name] ?? "none";
  const light = (name: string) => {
    const now = status(name);
    if (now === "unhealthy" || now === "crashed") return "bad";
    if (now === "healthy") return "good";
    if (now === "running")
      return findService(state, name)?.healthcheck ? "warn" : "good";
    return null;
  };
  const crash = event?.type === "compose.service.crashed";
  const label = (name: string) =>
    name === "db" && status(name) === "running"
      ? "đang chuẩn bị"
      : TEXT[status(name)];
  const webUp = isUp(state, "web") && isUp(state, "api");
  const phone = narrow
    ? ({ x: 262, y: 322, w: 122, h: 122 } as const)
    : ({ x: 942, y: 28, w: 136, h: 224 } as const);
  return (
    <>
      {[0, 1].map((index) => {
        const [ax, ay] = center(index);
        const [bx, by] = center(index + 1);
        const up = isUp(state, ORDER[index]!) && isUp(state, ORDER[index + 1]!);
        return (
          <Pipe
            key={index}
            points={
              narrow
                ? [
                    [ax, ay + h / 2],
                    [bx, by - h / 2],
                  ]
                : [
                    [ax + w / 2, ay],
                    [bx - w / 2, by],
                  ]
            }
            state={up ? "ok" : "idle"}
          />
        );
      })}
      <Pipe
        points={
          narrow
            ? [
                [216, 354],
                [262, 354],
              ]
            : [
                [center(2)[0] + w / 2, 138],
                [942, 138],
              ]
        }
        state={webUp ? "ok" : "idle"}
      />
      {narrow ? (
        <Pipe
          points={[
            [216, 62],
            [272, 62],
          ]}
          state="idle"
        />
      ) : (
        <Pipe
          points={[
            [160, 197],
            [160, 250],
          ]}
          state="idle"
        />
      )}
      <Spot id="volume:db-data">
        <Disk
          x={narrow ? 272 : 82}
          y={narrow ? 22 : 244}
          w={narrow ? 106 : 156}
          h={narrow ? 78 : 78}
          name="dữ liệu"
          off={!state.volumes.includes("db-data")}
        />
      </Spot>
      <Spot id="host">
        {narrow ? (
          <g>
            <Machine {...phone} name="Khách">
              <Pill
                x={phone.x + phone.w / 2}
                y={phone.y + 58}
                text={webUp ? "Vào được" : "Đang đợi"}
                tone={webUp ? "good" : "quiet"}
                anchor="middle"
                size={14}
              />
            </Machine>
          </g>
        ) : (
          <Phone
            {...phone}
            title="Mở web"
            state={webUp ? "Vào được" : "Đang đợi"}
            tone={webUp ? "good" : "quiet"}
          />
        )}
      </Spot>
      {ORDER.map((name, index) => {
        const [x, y] = center(index);
        const now = status(name);
        const needs = findService(state, name)?.dependsOn[0];
        const bad = now === "crashed" || now === "unhealthy";
        return (
          <Spot key={name} id={serviceId(name)}>
            <g transform={`translate(${x} ${y})`}>
              <g opacity={now === "none" ? 0.55 : 1}>
                <Crate
                  w={w}
                  h={h}
                  label={name}
                  size={narrow ? 18 : 22}
                  state={
                    now === "none" || now === "created"
                      ? "waiting"
                      : now === "crashed"
                        ? "bad"
                        : now === "stopped"
                          ? "off"
                          : "on"
                  }
                />
              </g>
              {now === "crashed" && (
                <g>
                  <path
                    d={`M${-w / 2 + 14} ${-h / 2 + 12}L${w / 2 - 14} ${h / 2 - 12}M${w / 2 - 14} ${-h / 2 + 12}L${-w / 2 + 14} ${h / 2 - 12}`}
                    stroke="var(--error)"
                    strokeWidth={9}
                    strokeLinecap="round"
                  />
                  <Pill
                    x={0}
                    y={-17}
                    text={name}
                    tone="plain"
                    anchor="middle"
                    size={20}
                  />
                </g>
              )}
              <g
                transform={
                  narrow
                    ? `translate(${-w / 2 - 28} 0) scale(.86)`
                    : `translate(${w / 2 - 6} ${-h / 2 - 6}) scale(.9)`
                }
              >
                <Light color={light(name)} />
              </g>
              <Pill
                x={narrow ? w / 2 - 4 : 0}
                y={narrow ? h / 2 - 12 : h / 2 + (index ? 14 : -14)}
                text={label(name)}
                tone={
                  bad
                    ? "bad"
                    : light(name) === "good"
                      ? "good"
                      : light(name) === "warn"
                        ? "data"
                        : "plain"
                }
                anchor={narrow ? "end" : "middle"}
                size={narrow ? 15 : 17}
              />
            </g>
            {needs && index === 1 && (
              <Words
                x={narrow ? x + 34 : x}
                y={narrow ? y - 71 : y + h / 2 + 72}
                size={15}
                weight={700}
                anchor={narrow ? "start" : "middle"}
              >
                {needs.condition === "service_healthy"
                  ? "chờ đèn xanh của db"
                  : "chỉ chờ db bật lên"}
              </Words>
            )}
          </Spot>
        );
      })}
      {crash && (
        <Mover
          at={narrow ? [138, 144] : [270, 138]}
          from={narrow ? [138, 166] : [377, 138]}
        >
          <Packet text="?" w={48} h={36} lost />
        </Mover>
      )}
    </>
  );
}
