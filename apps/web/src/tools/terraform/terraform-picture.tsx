import type { ReactNode } from "react";
import {
  Book,
  Crate,
  Pill,
  Pipe,
  Spot,
  Words,
} from "../../visualization/picture-kit";
import type { PictureProps } from "../../visualization/story";
import {
  cloudId,
  RESOURCES,
  type Attributes,
  type ResourceId,
  type TerraformState,
} from "./terraform-state";

type Rect = readonly [x: number, y: number, w: number, h: number];

const PLAN = {
  create: ["sẽ dựng", "good"],
  update: ["sửa tại chỗ", "ink"],
  replace: ["dỡ, dựng lại", "bad"],
  delete: ["sẽ dỡ", "bad"],
} as const;

/** A network holds a subnet, and the subnet holds a server. */
const nest = ([x, y, w, h]: Rect, narrow: boolean) => {
  const head = narrow ? 28 : 34;
  const pad = narrow ? 8 : 13;
  const subnet: Rect = [x + pad, y + head, w - pad * 2, h - head - pad];
  return {
    network: [x, y, w, h] as Rect,
    subnet,
    server: [
      subnet[0] + pad,
      subnet[1] + head,
      subnet[2] - pad * 2,
      subnet[3] - head - pad,
    ] as Rect,
  };
};

/** One value. It turns yellow when it differs from the real one. */
function Value({
  x,
  y,
  text,
  changed,
  size,
}: {
  x: number;
  y: number;
  text: string;
  changed: boolean;
  size: number;
}) {
  return (
    <g>
      {changed && (
        <rect
          x={x - 6}
          y={y - size - 1}
          width={text.length * size * 0.62 + 12}
          height={size + 9}
          rx={4}
          fill="var(--slip)"
          stroke="var(--slip-line)"
          strokeWidth={1.5}
        />
      )}
      <Words
        x={x}
        y={y}
        size={size}
        weight={600}
        mono
        tone={changed ? "slip" : "ink"}
      >
        {text}
      </Words>
    </g>
  );
}

/** The drawing, the book of records and the real machines, side by side. */
export function TerraformPicture({
  moment,
  narrow,
}: PictureProps<TerraformState>) {
  const { state, event } = moment;
  const drawing: Rect = narrow ? [6, 42, 232, 166] : [16, 50, 300, 270];
  const book: Rect = narrow ? [250, 14, 134, 194] : [366, 70, 200, 200];
  const ground: Rect = narrow ? [6, 250, 378, 214] : [628, 50, 448, 270];
  const size = narrow ? 14 : 16;
  const plan = nest(drawing, narrow);
  const land = nest(ground, narrow);
  const title: Readonly<Record<ResourceId, string>> = {
    network: "Mạng",
    subnet: "Subnet",
    server: "Máy chủ",
  };
  const planned = (id: ResourceId) =>
    state.plan?.find((change) => change.id === id);
  const values = (
    id: ResourceId,
    [x, y]: Rect,
    attributes: Attributes,
    other: Attributes | undefined,
  ): ReactNode =>
    id === "server"
      ? null
      : Object.entries(attributes).map(([key, value]) => (
          <Value
            key={key}
            x={x + (id === "network" ? 62 : 72) + (narrow ? 0 : 9)}
            y={y + (narrow ? 20 : 24)}
            text={value}
            size={size}
            changed={other !== undefined && other[key] !== value}
          />
        ));
  const wanted = state.config.server;
  const real = state.cloud.server;
  const removed =
    event?.type === "terraform.resource.destroyed" ||
    event?.type === "terraform.console.deleted"
      ? (event.payload.id as ResourceId)
      : null;
  const [sx, sy, sw, sh] = plan.server;
  const [rx, ry, rw, rh] = land.server;
  const big = real?.attributes.instance_type !== "t3.micro";
  return (
    <>
      <Pipe
        points={
          narrow
            ? [
                [238, 120],
                [250, 120],
              ]
            : [
                [316, 170],
                [366, 170],
              ]
        }
        state="idle"
      />
      <Pipe
        points={
          narrow
            ? [
                [318, 208],
                [318, 250],
              ]
            : [
                [566, 170],
                [628, 170],
              ]
        }
        state={state.state.server && real ? "ok" : "idle"}
      />
      <Words
        x={drawing[0]}
        y={narrow ? 29 : 32}
        size={narrow ? 18 : 22}
        weight={700}
      >
        Bản vẽ
      </Words>
      <Words
        x={drawing[0] + drawing[2]}
        y={narrow ? 29 : 32}
        size={15}
        weight={600}
        anchor="end"
        tone="soft"
      >
        main.tf
      </Words>
      <Words
        x={ground[0]}
        y={narrow ? 237 : 32}
        size={narrow ? 18 : 22}
        weight={700}
      >
        Đồ thật trên cloud
      </Words>
      {(["network", "subnet"] as const).map((id) => {
        const [x, y, w, h] = plan[id];
        return (
          <Spot key={id} id={`config-${id}`}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={4}
              fill={id === "network" ? "var(--box)" : "none"}
              stroke="var(--crate-line)"
              strokeWidth={2.5}
              strokeDasharray="8 5"
            />
            <Words
              x={x + 10}
              y={y + (narrow ? 20 : 24)}
              size={size}
              weight={700}
            >
              {title[id]}
            </Words>
            {values(
              id,
              plan[id],
              state.config[id] ?? {},
              state.cloud[id]?.attributes,
            )}
          </Spot>
        );
      })}
      <Spot id="config-server">
        <rect
          x={sx}
          y={sy}
          width={sw}
          height={sh}
          rx={4}
          fill="var(--box)"
          stroke={wanted ? "var(--crate-line)" : "var(--off)"}
          strokeWidth={2.5}
          strokeDasharray="8 5"
        />
        <Words
          x={sx + 12}
          y={sy + (narrow ? 22 : 30)}
          size={narrow ? 16 : 20}
          weight={700}
          tone={wanted ? "ink" : "soft"}
        >
          {wanted ? "Máy chủ" : "không vẽ nữa"}
        </Words>
        {Object.entries(wanted ?? {}).map(([key, value], index) => (
          <Value
            key={key}
            x={sx + 14}
            y={sy + (narrow ? 46 + index * 25 : 66 + index * 34)}
            text={value}
            size={narrow ? 15 : 18}
            changed={real !== undefined && real.attributes[key] !== value}
          />
        ))}
      </Spot>
      <Book
        x={book[0]}
        y={book[1]}
        w={book[2]}
        h={book[3]}
        title="Sổ ghi"
        note={narrow ? undefined : "state"}
      >
        {RESOURCES.map(({ id }, index) => {
          const known = state.state[id];
          const y = book[1] + (narrow ? 72 : 76) + index * 42;
          const lost = known && !state.cloud[id];
          return (
            <Spot key={id} id={`plan-${id}`}>
              <Words
                x={book[0] + 32}
                y={y}
                size={18}
                weight={700}
                mono
                tone={known ? (lost ? "bad" : "ink") : "soft"}
              >
                {known ? cloudId(id, known.serial) : "—"}
              </Words>
            </Spot>
          );
        })}
      </Book>
      {(["network", "subnet"] as const).map((id) => {
        const [x, y, w, h] = land[id];
        const item = state.cloud[id];
        const change = planned(id);
        return (
          <Spot key={id} id={`cloud-${id}`}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={12}
              fill={item ? "var(--box)" : "none"}
              fillOpacity={id === "network" ? 0.55 : 0.7}
              stroke={
                removed === id
                  ? "var(--error)"
                  : item
                    ? "var(--ink)"
                    : "var(--pipe)"
              }
              strokeWidth={item ? 4 : 3}
              strokeDasharray={item ? undefined : "6 6"}
            />
            <Words
              x={x + 14}
              y={y + (narrow ? 20 : 24)}
              size={size}
              weight={700}
            >
              {item ? cloudId(id, item.serial) : title[id]}
            </Words>
            {change && (
              <Pill
                x={x + w - 6}
                y={y + (narrow ? 1 : 3)}
                text={PLAN[change.action][0]}
                tone={PLAN[change.action][1]}
                anchor="end"
                size={narrow ? 14 : 15}
              />
            )}
          </Spot>
        );
      })}
      <Spot id="cloud-server">
        {real ? (
          <g key={real.serial}>
            <g transform={`translate(${rx + rw / 2} ${ry + rh / 2})`}>
              <Crate
                w={rw}
                h={rh}
                label=""
                color={
                  real.attributes.ami === "ami-v2"
                    ? "var(--crate-2)"
                    : "var(--crate)"
                }
              />
            </g>
            <rect
              x={rx + rw / 2 - (narrow ? 74 : 92)}
              y={ry + rh / 2 - (narrow ? 38 : 46)}
              width={narrow ? 148 : 184}
              height={narrow ? 76 : 92}
              rx={8}
              fill="var(--box)"
            />
            <circle
              cx={rx + rw / 2 - (narrow ? 52 : 64)}
              cy={ry + rh / 2 - (narrow ? 15 : 17)}
              r={8}
              fill="var(--lamp)"
            />
            <Words
              x={rx + rw / 2 - (narrow ? 34 : 44)}
              y={ry + rh / 2 - (narrow ? 7 : 8)}
              size={narrow ? 22 : 27}
              weight={700}
              mono
            >
              {cloudId("server", real.serial)}
            </Words>
            <Words
              x={rx + rw / 2}
              y={ry + rh / 2 + (narrow ? 24 : 28)}
              size={size}
              weight={big ? 700 : 600}
              anchor="middle"
            >
              {`${real.attributes.instance_type}, ${real.attributes.ami}`}
            </Words>
          </g>
        ) : (
          <>
            <rect
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              rx={6}
              fill="none"
              stroke={
                removed || state.state.server ? "var(--error)" : "var(--pipe)"
              }
              strokeWidth={4}
              strokeDasharray="6 6"
            />
            <Words
              x={rx + rw / 2}
              y={ry + rh / 2 + 7}
              size={18}
              weight={700}
              anchor="middle"
              tone={removed ? "bad" : "ink"}
            >
              {removed ? "không còn máy nào" : "chưa có máy"}
            </Words>
          </>
        )}
        {planned("server") && (
          <Pill
            x={rx + rw - 8}
            y={ry + rh - (narrow ? 22 : 27)}
            text={PLAN[planned("server")!.action][0]}
            tone={PLAN[planned("server")!.action][1]}
            anchor="end"
            size={narrow ? 15 : 18}
          />
        )}
      </Spot>
    </>
  );
}
