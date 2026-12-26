import {
  useContext,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  line,
  pillWidth,
  StageContext,
  type Point,
} from "./picture-stage-context";
import { textWidth } from "./scene-layout";

// Shapes that every picture shares. All coordinates are in picture units,
// which are close to one CSS pixel. Text never goes below 15 units.

/** Makes a part of the picture answer to a click, when the lab allows it. */
export function Spot({ id, children }: { id: string; children: ReactNode }) {
  const { nodes, selected, onSelect } = useContext(StageContext);
  const node = nodes?.get(id);
  if (!node || !onSelect) return <g>{children}</g>;
  const toggle = () => onSelect(selected === id ? null : id);
  return (
    <g
      className="pic-spot"
      data-part={id}
      role="button"
      tabIndex={0}
      aria-label={[node.title, node.status, ...(node.tags ?? [])]
        .filter(Boolean)
        .join(", ")}
      aria-pressed={selected === id}
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        toggle();
      }}
    >
      {children}
    </g>
  );
}

/** A thing that travels. It follows `via` from its last place to the new one. */
export function Mover({
  at: [x, y],
  via = [],
  from,
  faded,
  children,
}: {
  at: Point;
  via?: readonly Point[];
  /** Where it comes from when it first appears. */
  from?: Point | undefined;
  faded?: boolean;
  children: ReactNode;
}) {
  const element = useRef<SVGGElement>(null);
  const last = useRef<Point | null>(null);
  const { pace } = useContext(StageContext);
  useLayoutEffect(() => {
    const start = last.current ?? from;
    last.current = [x, y];
    const target = element.current;
    if (!start || !pace || !target?.animate) return;
    if (start[0] === x && start[1] === y) return;
    const points = [start, ...via, [x, y] as const];
    const lengths = points.map(([px, py], index) =>
      index
        ? Math.hypot(px - points[index - 1]![0], py - points[index - 1]![1])
        : 0,
    );
    const total = lengths.reduce((sum, item) => sum + item, 0) || 1;
    let passed = 0;
    const animation = target.animate(
      points.map(([px, py], index) => ({
        transform: `translate(${px}px, ${py}px)`,
        offset: Math.min(1, (passed += lengths[index]!) / total),
      })),
      { duration: pace, easing: "cubic-bezier(.45,.05,.35,1)" },
    );
    return () => animation.cancel();
    // The route belongs to the new place, so only the place starts a journey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, y]);
  return (
    <g
      ref={element}
      className="pic-mover"
      style={{
        transform: `translate(${x}px, ${y}px)`,
        opacity: faded ? 0.35 : 1,
      }}
    >
      {children}
    </g>
  );
}

type TextTone = "ink" | "soft" | "bad" | "good" | "paper" | "slip";

export function Words({
  x,
  y,
  size = 16,
  weight = 500,
  anchor = "start",
  tone = "ink",
  mono,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  weight?: number;
  anchor?: "start" | "middle" | "end";
  tone?: TextTone;
  mono?: boolean;
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      className={mono ? "pic-mono" : undefined}
      data-tone={tone}
    >
      {children}
    </text>
  );
}

const PILLS = {
  ink: ["var(--ink)", "paper"],
  good: ["var(--good)", "paper"],
  bad: ["var(--error)", "paper"],
  quiet: ["var(--off)", "ink"],
  data: ["var(--slip)", "slip"],
  plain: ["var(--box)", "ink"],
} as const;

/** A short state. `x` is its left edge, or its middle or right edge. */
export function Pill({
  x,
  y,
  text,
  tone = "quiet",
  anchor = "start",
  size = 15,
}: {
  x: number;
  y: number;
  text: string;
  tone?: keyof typeof PILLS;
  anchor?: "start" | "middle" | "end";
  size?: number;
}) {
  const width = pillWidth(text, size);
  const height = size + 14;
  const left =
    anchor === "start" ? x : anchor === "middle" ? x - width / 2 : x - width;
  const [fill, ink] = PILLS[tone];
  return (
    <g>
      <rect
        x={left}
        y={y}
        width={width}
        height={height}
        rx={height / 2}
        fill={fill}
      />
      <Words
        x={left + width / 2}
        y={y + height / 2 + size * 0.36}
        size={size}
        weight={700}
        anchor="middle"
        tone={ink}
      >
        {text}
      </Words>
    </g>
  );
}

/** The way between two places. Things travel along it. */
export function Pipe({
  points,
  state = "ok",
}: {
  points: readonly Point[];
  state?: "ok" | "slow" | "cut" | "idle";
}) {
  return <path className="pic-pipe" d={line(points)} data-state={state} />;
}

/** A computer. Its lamp goes out and its case turns grey when it dies. */
export function Machine({
  x,
  y,
  w,
  h,
  name,
  note,
  tag,
  main,
  dead,
  bad,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  /** Quiet role on the right. A tag replaces it. */
  note?: string | undefined;
  tag?: string | undefined;
  main?: boolean;
  dead?: boolean;
  bad?: boolean;
  children?: ReactNode;
}) {
  return (
    <g className="pic-machine" data-dead={dead || undefined}>
      <rect
        className="pic-shade"
        x={x + 5}
        y={y + 6}
        width={w}
        height={h}
        rx={14}
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill={dead ? "var(--off)" : "var(--box)"}
        stroke={
          bad && !dead ? "var(--error)" : main && !dead ? "var(--ink)" : "none"
        }
        strokeWidth={4}
      />
      <circle
        cx={x + 21}
        cy={y + 27}
        r={7}
        fill={dead ? "var(--ink-soft)" : "var(--lamp)"}
      />
      <Words x={x + 36} y={y + 34} size={20} weight={700}>
        {name}
      </Words>
      {tag && !dead ? (
        <Pill
          x={x + w - (w < 200 ? 6 : 10)}
          y={y + 12}
          text={tag}
          size={w < 200 ? 14 : 15}
          tone={bad ? "bad" : "ink"}
          anchor="end"
        />
      ) : (
        note && (
          <Words
            x={x + w - 14}
            y={y + 33}
            size={15}
            weight={600}
            anchor="end"
            tone={dead ? "bad" : "soft"}
          >
            {note}
          </Words>
        )
      )}
      {children}
    </g>
  );
}

/** The phone of a customer. On a narrow picture it lies on its side. */
export function Phone({
  x,
  y,
  w,
  h,
  who = "Khách hàng",
  title,
  state,
  tone,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  who?: string;
  title: string;
  state: string;
  tone: "good" | "bad" | "quiet";
}) {
  const flat = w > h;
  const center = x + w / 2;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={flat ? 20 : 24}
        fill="var(--ink)"
      />
      <rect
        x={x + 7}
        y={y + 7}
        width={w - 14}
        height={h - 14}
        rx={flat ? 14 : 18}
        fill="var(--box)"
      />
      {flat ? (
        <>
          <Words x={x + 24} y={y + h / 2 - 8} size={15} tone="soft">
            {who}
          </Words>
          <Words x={x + 24} y={y + h / 2 + 18} size={20} weight={700}>
            {title}
          </Words>
          <Pill
            x={x + w - 20}
            y={y + h / 2 - 15}
            text={state}
            tone={tone}
            anchor="end"
          />
        </>
      ) : (
        <>
          <rect
            x={center - 18}
            y={y + 15}
            width={36}
            height={6}
            rx={3}
            fill="var(--off)"
          />
          <Words x={center} y={y + 52} size={15} anchor="middle" tone="soft">
            {who}
          </Words>
          <Words x={center} y={y + 82} size={22} weight={700} anchor="middle">
            {title}
          </Words>
          <Pill
            x={center}
            y={y + h - 62}
            text={state}
            tone={tone}
            anchor="middle"
          />
        </>
      )}
    </g>
  );
}

/** An order: a yellow slip with a torn edge. The origin is its middle. */
export function Slip({ text, size = 1 }: { text: string; size?: number }) {
  return (
    <g transform={`scale(${size})`}>
      <path
        d="M-17 -25H17Q21 -25 21 -21V25L14 20 7 25 0 20 -7 25 -14 20 -21 25V-21Q-21 -25 -17 -25Z"
        fill="var(--slip)"
        stroke="var(--slip-line)"
        strokeWidth={1.5}
      />
      <Words x={0} y={6} size={22} weight={700} anchor="middle" tone="slip">
        {text}
      </Words>
    </g>
  );
}

/** Where a slip or packet belongs. A lost one leaves a red hole. */
export function Slot({
  x,
  y,
  w,
  h,
  missing,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  missing?: boolean;
}) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={7}
        className="pic-slot"
        data-missing={missing || undefined}
      />
      {missing && (
        <Words
          x={x}
          y={y + 9}
          size={25}
          weight={700}
          anchor="middle"
          tone="bad"
        >
          ?
        </Words>
      )}
    </g>
  );
}

/** A numbered envelope. The origin is its middle. */
export function Packet({
  text,
  w = 58,
  h = 44,
  lost,
}: {
  text: string;
  w?: number;
  h?: number;
  lost?: boolean;
}) {
  return (
    <g opacity={lost ? 0.75 : 1} transform={lost ? "rotate(24)" : undefined}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={6}
        fill="var(--slip)"
        stroke={lost ? "var(--error)" : "var(--slip-line)"}
        strokeWidth={lost ? 3 : 1.5}
      />
      <path
        d={`M${-w / 2 + 2} ${-h / 2 + 2}L0 ${-h / 2 + 15}L${w / 2 - 2} ${-h / 2 + 2}`}
        fill="none"
        stroke="var(--slip-line)"
        strokeWidth={1.5}
      />
      <Words
        x={0}
        y={h / 2 - 7}
        size={20}
        weight={700}
        anchor="middle"
        tone="slip"
      >
        {text}
      </Words>
    </g>
  );
}

/** A container: a crate with ribs. The origin is its middle. */
export function Crate({
  w = 84,
  h = 58,
  label,
  color = "var(--crate)",
  state = "on",
}: {
  w?: number;
  h?: number;
  label: string;
  color?: string;
  /** A stopped crate stays, without colour. A waiting one is an outline. */
  state?: "on" | "off" | "waiting" | "bad";
}) {
  const ghost = state === "waiting";
  const ribs = [0.12, 0.26, 0.74, 0.88];
  return (
    <g>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={5}
        fill={ghost ? "var(--box)" : state === "off" ? "var(--off)" : color}
        stroke={state === "bad" ? "var(--error)" : "var(--crate-line)"}
        strokeWidth={state === "bad" ? 4 : 2}
        strokeDasharray={ghost ? "5 5" : undefined}
      />
      {!ghost &&
        ribs.map((part) => (
          <path
            key={part}
            d={`M${-w / 2 + w * part} ${-h / 2 + 7}V${h / 2 - 7}`}
            stroke="var(--crate-line)"
            strokeWidth={2}
            opacity={0.35}
          />
        ))}
      <rect
        x={-Math.min(w - 8, textWidth(label, 15) * 1.05 + 12) / 2}
        y={-13}
        width={Math.min(w - 8, textWidth(label, 15) * 1.05 + 12)}
        height={26}
        rx={4}
        fill={state === "off" ? "var(--off)" : "var(--box)"}
      />
      <Words
        x={0}
        y={5.5}
        size={15}
        weight={700}
        anchor="middle"
        tone={state === "off" ? "soft" : "ink"}
      >
        {label}
      </Words>
    </g>
  );
}

/** A clock face. The part that has passed is filled. */
export function Clock({
  x,
  y,
  r = 26,
  part,
  bad,
}: {
  x: number;
  y: number;
  r?: number;
  /** From 0 to 1. */
  part: number;
  bad?: boolean;
}) {
  const angle = Math.min(part, 0.9999) * 2 * Math.PI;
  const tip: Point = [x + r * Math.sin(angle), y - r * Math.cos(angle)];
  return (
    <g>
      <circle cx={x} cy={y} r={r + 4} fill="var(--ink)" />
      <circle cx={x} cy={y} r={r} fill="var(--box)" />
      {part > 0 && (
        <path
          d={`M${x} ${y}V${y - r}A${r} ${r} 0 ${part > 0.5 ? 1 : 0} 1 ${tip[0]} ${tip[1]}Z`}
          fill={bad ? "var(--error)" : "var(--pipe)"}
        />
      )}
      <path
        d={`M${x} ${y}L${x + (tip[0] - x) * 0.78} ${y + (tip[1] - y) * 0.78}`}
        stroke="var(--ink)"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={x} cy={y} r={4} fill="var(--ink)" />
    </g>
  );
}
