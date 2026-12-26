import {
  Clock,
  Crate,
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
  isReady,
  NODE_CAPACITY,
  readyPods,
  type KubernetesState,
} from "./kubernetes-state";

type Box = readonly [x: number, y: number, w: number, h: number];

const LAYOUTS = {
  wide: {
    phone: [24, 32, 150, 266] as Box,
    door: [262, 116, 138, 98] as Box,
    node: (index: number): Box => [500, 6 + index * 109, 570, 100],
    first: 184,
    step: 104,
    crate: [96, 62] as const,
    toNode: (index: number): Point[] => [
      [400, 165],
      [500, 56 + index * 109],
    ],
    entry: [
      [174, 165],
      [262, 165],
    ] as Point[],
  },
  tall: {
    phone: [50, 4, 290, 80] as Box,
    door: [50, 106, 160, 42] as Box,
    node: (index: number): Box => [30, 168 + index * 92, 354, 84],
    first: 149,
    step: 55,
    crate: [50, 46] as const,
    toNode: (index: number): Point[] => [
      [60, 128],
      [14, 150],
      [14, 210 + index * 92],
      [30, 210 + index * 92],
    ],
    entry: [
      [130, 84],
      [130, 106],
    ] as Point[],
  },
};

const COLORS: Readonly<Record<string, string>> = {
  "shop:2.0": "var(--crate-2)",
  "shop:3.0": "var(--crate-3)",
};

export function KubernetesPicture({
  moment,
  narrow,
}: PictureProps<KubernetesState>) {
  const { state, event } = moment;
  const place = narrow ? LAYOUTS.tall : LAYOUTS.wide;
  const [px, py, pw, ph] = place.phone;
  const [dx, dy, dw, dh] = place.door;
  const [cw, ch] = place.crate;
  const open = readyPods(state).length > 0;
  const seat = (nodeName: string, slot: number): Point => {
    const [x, y, , h] = place.node(
      state.nodes.findIndex(({ name }) => name === nodeName),
    );
    return [x + place.first + slot * place.step, y + h / 2];
  };
  const slotOf = (name: string, node: string) =>
    state.pods
      .filter((pod) => pod.node === node)
      .findIndex((pod) => pod.name === name);
  const waiting = state.pods.filter((pod) => !pod.node);
  const served =
    event?.type === "k8s.request.served"
      ? state.pods.find(({ name }) => name === event.payload.name)
      : undefined;
  const servedNode = state.nodes.findIndex(({ name }) => name === served?.node);

  return (
    <>
      <Pipe points={place.entry} state={open ? "ok" : "cut"} />
      {state.nodes.map(({ name }, index) => {
        const here = state.pods.filter((pod) => pod.node === name);
        if (!here.length) return null;
        return (
          <Pipe
            key={name}
            points={place.toNode(index)}
            state={here.some((pod) => isReady(state, pod)) ? "ok" : "cut"}
          />
        );
      })}
      <Phone
        x={px}
        y={py}
        w={pw}
        h={ph}
        title="Mở web"
        state={open ? "Mở được ✓" : "Lỗi kết nối"}
        tone={open ? "good" : "bad"}
      />
      <Spot id="service">
        <rect x={dx} y={dy} width={dw} height={dh} rx={12} fill="var(--ink)" />
        <Words
          x={dx + dw / 2}
          y={dy + (narrow ? 27 : 42)}
          size={18}
          weight={700}
          anchor="middle"
          tone="paper"
        >
          Cửa vào
        </Words>
        {!narrow && (
          <Words
            x={dx + dw / 2}
            y={dy + 68}
            size={15}
            anchor="middle"
            tone="paper"
          >
            tới bản còn sống
          </Words>
        )}
      </Spot>
      <Spot id="deployment">
        <Pill
          x={narrow ? 275 : dx + dw / 2}
          y={narrow ? 112 : 262}
          text={state.applied ? `Cần ${state.replicas} bản` : "Chưa khai báo"}
          tone="plain"
          anchor="middle"
          size={16}
        />
      </Spot>
      {waiting.map((pod, index) => (
        <g
          key={pod.name}
          transform={`translate(${narrow ? 362 - index * 10 : 280 + index * 50} ${narrow ? 127 : 310})`}
        >
          <Spot id={pod.name}>
            <Crate w={44} h={30} label="?" state="waiting" />
          </Spot>
        </g>
      ))}
      {state.nodes.map(({ name, ready }, index) => {
        const [x, y, w, h] = place.node(index);
        const evicted = state.pods.some(
          (pod) => pod.node === name && pod.phase === "Terminating",
        );
        const cx = x + w - (narrow ? 42 : 74);
        return (
          <Spot id={name} key={name}>
            <Machine x={x} y={y} w={w} h={h} name={name} dead={!ready}>
              {!ready && (
                <Words
                  x={x + 14}
                  y={y + (narrow ? 60 : 66)}
                  size={15}
                  weight={600}
                  tone="bad"
                >
                  {narrow ? "Tắt" : "Mất điện"}
                </Words>
              )}
              {!ready && (
                <>
                  <Clock
                    x={cx}
                    y={y + h / 2 - 11}
                    r={narrow ? 18 : 22}
                    part={evicted ? 1 : 0.06}
                  />
                  <Words
                    x={cx}
                    y={y + h - (narrow ? 8 : 9)}
                    size={15}
                    weight={600}
                    anchor="middle"
                  >
                    {evicted ? "đủ 5 phút" : "chờ 5 phút"}
                  </Words>
                </>
              )}
            </Machine>
          </Spot>
        );
      })}
      {state.pods.map((pod) => {
        if (!pod.node) return null;
        const slot = slotOf(pod.name, pod.node);
        if (slot >= NODE_CAPACITY) return null;
        const alive = isReady(state, pod);
        return (
          <Mover
            key={pod.name}
            at={seat(pod.node, slot)}
            from={narrow ? [275, 128] : [331, 278]}
          >
            <Spot id={pod.name}>
              <Crate
                w={cw}
                h={ch}
                label={
                  pod.image === "shop:1.0"
                    ? "web"
                    : `${narrow ? "" : "web "}${pod.image.split(":")[1]}`
                }
                color={COLORS[pod.image] ?? "var(--crate)"}
                state={
                  alive
                    ? "on"
                    : pod.phase === "ImagePullBackOff"
                      ? "bad"
                      : pod.phase === "ContainerCreating"
                        ? "waiting"
                        : "off"
                }
              />
            </Spot>
          </Mover>
        );
      })}
      {served && servedNode >= 0 && (
        <Mover
          key={`request-${state.requests}`}
          at={[
            seat(served.node!, slotOf(served.name, served.node!))[0] +
              cw / 2 -
              8,
            seat(served.node!, slotOf(served.name, served.node!))[1] -
              ch / 2 +
              2,
          ]}
          from={[px + pw / 2, py + ph / 2]}
          via={[...place.entry, ...place.toNode(servedNode)]}
        >
          <Packet text="" w={narrow ? 32 : 40} h={narrow ? 22 : 28} />
        </Mover>
      )}
    </>
  );
}
