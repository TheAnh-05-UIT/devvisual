import {
  Disk,
  Mover,
  Phone,
  Pill,
  Pipe,
  Spot,
  Strip,
  Words,
} from "../../visualization/picture-kit";
import type { Point } from "../../visualization/picture-stage-context";
import type { PictureProps } from "../../visualization/story";
import { nodeId } from "./docker-scenes";
import type { DockerState } from "./docker-state";
import { placesOf } from "./container-places";

const cut = (text: string, length: number) => {
  const letters = [...text];
  return letters.length > length
    ? `${letters.slice(0, length - 1).join("")}…`
    : text;
};

/** The boxes on their networks, the way in from outside, and the disk. */
export function ResourcesPicture({
  moment,
  narrow,
}: PictureProps<DockerState>) {
  const { state, event, before } = moment;
  const { containers, notesVolume, labNetwork } = state;
  const taken = placesOf(containers);
  // One box alone may be large. Several share the room.
  const crowd = taken.reduce(
    (most, id, index) => (id ? Math.max(most, index + 1) : most),
    1,
  );
  const big = crowd <= 2;
  const w = narrow ? (big ? 172 : 158) : big ? 320 : 172;
  const h = narrow ? (big ? 156 : 78) : big ? 134 : 104;
  const slot = (index: number): Point =>
    narrow
      ? [
          102 + (index % 2) * 186,
          (big ? 204 : 168) + Math.floor(index / 2) * 122,
        ]
      : big
        ? [392 + index * 382, 144]
        : [310 + index * 206, 138];
  const disk = narrow
    ? ([66, 346, 258, 100] as const)
    : ([433, 238, 300, 88] as const);
  const diskTop: Point = [disk[0] + disk[2] / 2, disk[1]];
  const type = event?.type;
  const gone = before.containers.filter(
    ({ id }) => !containers.some((item) => item.id === id),
  );
  const host = narrow
    ? ([6, 6, 378, 72] as const)
    : ([20, 34, 150, 200] as const);
  const bus = 238;
  const cable = (index: number): Point[] => {
    const [x, y] = slot(index);
    return narrow
      ? [[x, y + h / 2], [x, 322], [diskTop[0], 322], diskTop]
      : [[x, y + h / 2], [x, 220], [diskTop[0], 220], diskTop];
  };
  const doorway = (index: number): Point[] => {
    const [x, y] = slot(index);
    return narrow
      ? [
          [x, 78],
          [x, y - h / 2],
        ]
      : [
          [170, 52],
          [x, 52],
          [x, y - h / 2],
        ];
  };
  const place = (id: string) => taken.indexOf(id);
  const writer = containers.find(({ name }) => name === event?.payload.name);
  const inBox = (index: number): Point => {
    const [x, y] = slot(index);
    return [x - w / 2 + 14, y + h / 2 - (big ? 28 : 22)];
  };
  return (
    <>
      {big &&
        [0, 1].map((index) => (
          <rect
            key={index}
            x={slot(index)[0] - w / 2}
            y={slot(index)[1] - h / 2}
            width={w}
            height={h}
            rx={6}
            className="pic-slot pic-slot-strong"
          />
        ))}
      {containers.map((container) => {
        const index = place(container.id);
        const port = container.resources?.hostPort;
        const on = container.status === "running";
        const talks =
          port || !labNetwork || type === "docker.container.written";
        return (
          <g key={container.id}>
            {talks && (
              <Pipe
                points={doorway(index)}
                state={port && on ? "ok" : on ? "idle" : "cut"}
              />
            )}
            {container.resources?.mountsNotes && <Pipe points={cable(index)} />}
          </g>
        );
      })}
      <Spot id="host">
        <Phone
          x={host[0]}
          y={host[1]}
          w={host[2]}
          h={host[3]}
          who="Bạn"
          title="Máy bạn"
          state="Ghi, đọc"
          tone="quiet"
        />
      </Spot>
      {gone.map(({ id }) => {
        const [x, y] = slot(placesOf(before.containers).indexOf(id));
        return (
          <rect
            key={id}
            x={x - w / 2}
            y={y - h / 2}
            width={w}
            height={h}
            rx={6}
            className="pic-slot pic-slot-strong"
            data-missing
          />
        );
      })}
      {!containers.length && !gone.length && (
        <g>
          <Words x={slot(0)[0]} y={slot(0)[1] + 6} anchor="middle" weight={600}>
            Chưa có hộp
          </Words>
        </g>
      )}
      {notesVolume && (
        <Spot id="volume">
          <Disk
            x={disk[0]}
            y={disk[1]}
            w={disk[2]}
            h={disk[3]}
            name={narrow ? "" : "Ổ notes"}
          />
          {narrow && (
            <Words
              x={disk[0] + disk[2] / 2}
              y={disk[1] + 20}
              weight={700}
              anchor="middle"
            >
              Ổ notes
            </Words>
          )}
        </Spot>
      )}
      {containers.map((container) => {
        const index = place(container.id);
        const [x, y] = slot(index);
        const on = container.status === "running";
        return (
          <Spot key={container.id} id={nodeId(container)}>
            <g transform={`translate(${x} ${y})`}>
              <rect
                x={-w / 2}
                y={-h / 2}
                width={w}
                height={h}
                rx={7}
                fill={on ? "var(--crate)" : "var(--off)"}
                stroke="var(--crate-line)"
                strokeWidth={3}
              />
              <circle
                cx={w / 2 - 16}
                cy={-h / 2 + 18}
                r={7}
                fill={on ? "var(--lamp)" : "var(--ink-soft)"}
                stroke="var(--box)"
                strokeWidth={2.5}
              />
              <Words x={-w / 2 + 14} y={-h / 2 + 25} size={18} weight={700}>
                {cut(container.name, 10)}
              </Words>
              <Words x={-w / 2 + 14} y={-h / 2 + 46} size={14}>
                {container.resources?.hostPort && on
                  ? `cổng ${container.resources.hostPort}`
                  : `${container.id}, ${on ? "đang chạy" : "đã dừng"}`}
              </Words>
            </g>
            {labNetwork &&
              (container.resources?.networks ?? []).map((network, n) => (
                <Pill
                  key={network}
                  x={x - w / 2 + 10 + n * 66}
                  y={y + h / 2 - 36}
                  text={network}
                  tone={network === "lab" ? "ink" : "plain"}
                  size={14}
                />
              ))}
          </Spot>
        );
      })}
      {containers.map((container) =>
        container.ownNote === undefined ? null : (
          <Mover
            key={`own-${container.id}-${container.ownNote}`}
            at={inBox(place(container.id))}
            from={doorway(place(container.id))[0]}
            via={doorway(place(container.id)).slice(1)}
          >
            <Strip
              w={w - 28}
              h={big ? 34 : 28}
              text={cut(container.ownNote, narrow ? 14 : 20)}
            />
          </Mover>
        ),
      )}
      {notesVolume?.text != null && (
        <Mover
          key={`note-${notesVolume.text}`}
          at={[
            disk[0] + (narrow ? 16 : 92),
            disk[1] + disk[3] - (narrow ? 38 : 26),
          ]}
          from={
            type === "docker.volume.written" && writer
              ? doorway(place(writer.id))[0]
              : undefined
          }
          via={
            writer
              ? [
                  ...doorway(place(writer.id)).slice(1),
                  ...cable(place(writer.id)),
                ]
              : []
          }
        >
          <Strip
            w={narrow ? 226 : 194}
            h={32}
            text={cut(notesVolume.text, narrow ? 17 : 16)}
          />
        </Mover>
      )}
      {moment.run?.command === "docker volume rm notes" &&
        moment.run.result.status === "failed" && (
          <Pill
            x={narrow ? 195 : 752}
            y={narrow ? 300 : bus + 28}
            text="Không xóa được, đang dùng"
            tone="bad"
            size={narrow ? 14 : 16}
            anchor={narrow ? "middle" : "start"}
          />
        )}
      {moment.run?.command.startsWith("note read") &&
        moment.run.result.status === "succeeded" && (
          <Pill
            x={narrow ? 375 : 95}
            y={narrow ? 88 : 252}
            text={`Đọc được: ${cut(moment.run.result.stdout.trim(), 14)}`}
            tone="good"
            size={14}
            anchor={narrow ? "end" : "middle"}
          />
        )}
    </>
  );
}
