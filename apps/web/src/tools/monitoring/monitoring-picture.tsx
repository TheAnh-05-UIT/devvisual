import {
  Clock,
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
import {
  FOR,
  isSilenced,
  statusOf,
  THRESHOLD,
  type AlertName,
  type MonitoringState,
} from "./monitoring-state";

const SLOTS = 12;

/** A bell. It swings and shows waves while its alert is on. */
function Bell({ on, muted }: { on: boolean; muted: boolean }) {
  return (
    <g>
      <g transform={on ? "rotate(14)" : undefined}>
        <path
          d="M-27 20Q-19 13 -19 -4A19 19 0 0 1 19 -4Q19 13 27 20Z"
          fill={on ? "var(--error)" : "var(--off)"}
          stroke="var(--ink)"
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <circle cx={0} cy={27} r={6.5} fill="var(--ink)" />
        <circle cx={0} cy={-26} r={4.5} fill="var(--ink)" />
      </g>
      {on && !muted && (
        <path
          d="M-37 -16A34 34 0 0 0 -37 14M37 -16A34 34 0 0 1 37 14"
          fill="none"
          stroke="var(--error)"
          strokeWidth={5}
          strokeLinecap="round"
        />
      )}
      {muted && (
        <path
          d="M-28 -28L28 30"
          stroke="var(--ink)"
          strokeWidth={6}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** A machine, the line of its samples, the bells and the phone on duty. */
export function MonitoringPicture({
  moment,
  narrow,
}: PictureProps<MonitoringState>) {
  const { state, event } = moment;
  const server = narrow
    ? ([8, 6, 374, 62] as const)
    : ([16, 50, 200, 190] as const);
  const screen = narrow
    ? ([8, 104, 374, 196] as const)
    : ([282, 14, 440, 304] as const);
  const plot = {
    x: screen[0] + (narrow ? 20 : 26),
    y: screen[1] + (narrow ? 44 : 60),
    w: screen[2] - (narrow ? 84 : 112),
    h: screen[3] - (narrow ? 82 : 112),
  };
  const at = (index: number, value: number): Point => [
    plot.x + ((index + SLOTS - state.samples.length) * plot.w) / (SLOTS - 1),
    plot.y + plot.h * (1 - value / 100),
  ];
  const runs: Point[][] = [];
  state.samples.forEach((value, index) => {
    if (value === null) return;
    if (index && state.samples[index - 1] !== null)
      runs.at(-1)!.push(at(index, value));
    else runs.push([at(index, value)]);
  });
  const last = state.samples.at(-1);
  const end = at(state.samples.length - 1, last ?? 0);
  const alerts: readonly AlertName[] = state.downRule
    ? ["HighCPU", "InstanceDown"]
    : ["HighCPU"];
  const bell = (index: number): Point =>
    narrow
      ? [state.downRule ? 90 + index * 172 : 195, 346]
      : [830, state.downRule ? 88 + index * 156 : 150];
  const phone = narrow
    ? ([8, 404, 374, 70] as const)
    : ([956, 54, 124, 216] as const);
  const anyFiring = alerts.some(
    (name) => statusOf(state.alerts[name]) === "firing",
  );
  const sending = event?.type === "monitoring.notice.sent";
  const scraping = event?.type === "monitoring.sample.scraped";
  const wire: readonly Point[] = narrow
    ? [
        [195, 68],
        [195, 104],
      ]
    : [
        [216, 166],
        [282, 166],
      ];
  const toPhone = (index: number): Point[] =>
    narrow
      ? [bell(index), [bell(index)[0], 404]]
      : [bell(index), [916, bell(index)[1]], [916, 162], [956, 162]];
  const sent = Math.max(
    alerts.findIndex((name) => name === event?.payload.alert),
    0,
  );
  return (
    <>
      <Pipe points={wire} state={state.exporter ? "ok" : "cut"} />
      {alerts.map((name, index) => (
        <g key={name}>
          <Pipe
            points={
              narrow
                ? [[bell(index)[0], 300], bell(index)]
                : [[722, bell(index)[1]], bell(index)]
            }
            state="idle"
          />
          <Pipe
            points={toPhone(index)}
            state={state.alerts[name].notified ? "ok" : "idle"}
          />
        </g>
      ))}
      <Spot id="exporter">
        <Machine
          x={server[0]}
          y={server[1]}
          w={server[2]}
          h={server[3]}
          name="Máy web"
          dead={!state.exporter}
          note={
            narrow
              ? state.exporter
                ? `CPU ${state.load}%`
                : "không trả lời"
              : undefined
          }
        >
          {!narrow && (
            <>
              <rect
                x={38}
                y={112}
                width={156}
                height={30}
                rx={6}
                fill="var(--stage)"
              />
              {state.exporter && (
                <rect
                  x={38}
                  y={112}
                  width={(156 * state.load) / 100}
                  height={30}
                  rx={6}
                  fill="var(--slip)"
                  stroke="var(--slip-line)"
                  strokeWidth={1.5}
                />
              )}
              <Words
                x={116}
                y={186}
                size={20}
                weight={700}
                anchor="middle"
                tone={state.exporter ? "ink" : "bad"}
              >
                {state.exporter ? `CPU ${state.load}%` : "không trả lời"}
              </Words>
            </>
          )}
        </Machine>
      </Spot>
      <Spot id="prometheus">
        <rect
          x={screen[0]}
          y={screen[1]}
          width={screen[2]}
          height={screen[3]}
          rx={12}
          fill="var(--box)"
          stroke="var(--ink)"
          strokeWidth={6}
        />
        <Words
          x={screen[0] + 20}
          y={screen[1] + (narrow ? 29 : 36)}
          size={narrow ? 17 : 20}
          weight={700}
        >
          Màn hình theo dõi
        </Words>
        <Words
          x={screen[0] + screen[2] - 18}
          y={screen[1] + (narrow ? 29 : 36)}
          size={15}
          weight={600}
          anchor="end"
          tone="soft"
        >
          {`giây ${state.clock}`}
        </Words>
        <path
          d={`M${plot.x} ${at(0, THRESHOLD)[1]}H${plot.x + plot.w + 8}`}
          stroke="var(--ink-soft)"
          strokeWidth={2}
          strokeDasharray="7 6"
        />
        <Words
          x={plot.x + plot.w + 13}
          y={at(0, THRESHOLD)[1] + (narrow ? 10 : 6)}
          size={14}
          weight={600}
          tone="soft"
        >
          {`${THRESHOLD}%`}
        </Words>
        <path
          d={`M${plot.x} ${plot.y + plot.h}H${plot.x + plot.w + 8}`}
          stroke="var(--off)"
          strokeWidth={2}
        />
        {runs.map((points, index) => (
          <g key={index}>
            <path
              d={points
                .map(([x, y], step) => `${step ? "L" : "M"}${x} ${y}`)
                .join("")}
              fill="none"
              stroke="var(--ink)"
              strokeWidth={narrow ? 4 : 5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {points.map(([x, y]) => (
              <circle
                key={x}
                cx={x}
                cy={y}
                r={narrow ? 5 : 6.5}
                fill="var(--slip)"
                stroke="var(--ink)"
                strokeWidth={2}
              />
            ))}
          </g>
        ))}
        {state.samples.map(
          (value, index) =>
            value === null && (
              <path
                key={index}
                d={`M${at(index, 0)[0] - 7} ${plot.y + plot.h - 20}l14 14m0 -14l-14 14`}
                stroke="var(--error)"
                strokeWidth={4.5}
                strokeLinecap="round"
              />
            ),
        )}
        {typeof last === "number" ? (
          <Words
            x={end[0] + 13}
            y={end[1] + 6}
            size={narrow ? 16 : 19}
            weight={700}
          >
            {`${last}%`}
          </Words>
        ) : (
          <Words
            x={plot.x + plot.w}
            y={plot.y + plot.h + (narrow ? 23 : 30)}
            weight={700}
            anchor="end"
            tone="bad"
          >
            không có số
          </Words>
        )}
      </Spot>
      <Spot id="alertmanager">
        {alerts.map((name, index) => {
          const [x, y] = bell(index);
          const alert = state.alerts[name];
          const status = statusOf(alert);
          const muted = isSilenced(state, name);
          const waited =
            alert.pendingSince === null ? 0 : state.clock - alert.pendingSince;
          return (
            <g key={name}>
              <circle cx={x} cy={y} r={narrow ? 34 : 48} fill="var(--stage)" />
              <g
                transform={`translate(${x} ${y - 2}) scale(${narrow ? 0.85 : 1.2})`}
              >
                <Bell on={status === "firing"} muted={muted} />
              </g>
              {status === "pending" && (
                <Clock
                  x={x + (narrow ? 44 : 48)}
                  y={y - (narrow ? 12 : 28)}
                  r={narrow ? 16 : 20}
                  part={waited / FOR}
                />
              )}
              <Words
                x={narrow ? x - 38 : x}
                y={narrow ? y + 6 : y + 66}
                weight={700}
                anchor={narrow ? "end" : "middle"}
                size={narrow ? 14 : 16}
              >
                {name === "HighCPU" ? "Quá tải" : "Mất tin"}
              </Words>
              {(muted || status !== "inactive") && (
                <Pill
                  x={narrow ? x + 36 : x}
                  y={narrow ? y + 8 : y - 76}
                  text={
                    muted
                      ? "tắt tiếng"
                      : status === "firing"
                        ? "kêu"
                        : `đếm ${waited}s`
                  }
                  tone={status === "firing" && !muted ? "bad" : "ink"}
                  anchor={narrow ? "start" : "middle"}
                  size={14}
                />
              )}
            </g>
          );
        })}
      </Spot>
      <Spot id="phone">
        <Phone
          x={phone[0]}
          y={phone[1]}
          w={phone[2]}
          h={phone[3]}
          who="Người trực"
          title={`${state.inbox} tin`}
          state={sending ? "đang rung" : anyFiring ? "báo động" : "yên lặng"}
          tone={sending || anyFiring ? "bad" : "quiet"}
        />
      </Spot>
      {scraping && (
        <Mover
          key={`scrape-${state.clock}`}
          at={narrow ? [195, 86] : state.exporter ? [262, 166] : [244, 166]}
          from={state.exporter ? wire[0] : wire[1]}
        >
          <Packet
            text={state.exporter ? String(last) : "?"}
            w={narrow ? 48 : 50}
            h={narrow ? 32 : 40}
            lost={!state.exporter}
          />
        </Mover>
      )}
      {sending && (
        <Mover
          key={`notice-${state.inbox}`}
          at={narrow ? [toPhone(sent)[1]![0], 394] : [932, 162]}
          from={bell(sent)}
          via={narrow ? [] : toPhone(sent).slice(1, 3)}
        >
          <Packet text="!" w={46} h={34} />
        </Mover>
      )}
    </>
  );
}
