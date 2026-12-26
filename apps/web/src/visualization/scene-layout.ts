import type { Scene, SceneEdge, SceneNode } from "./scene";

export type Point = Readonly<{ x: number; y: number }>;
export type Box = Readonly<{ x: number; y: number; w: number; h: number }>;
export type SceneLayout = Readonly<{
  narrow: boolean;
  width: number;
  height: number;
  boxes: ReadonlyMap<string, Box>;
  edges: ReadonlyMap<string, readonly Point[]>;
  laneLabels: readonly (Point & Readonly<{ text: string }>)[];
  /** Tinted ground of each network: its bar, and the area behind its members. */
  regions?: ReadonlyMap<string, readonly Box[]>;
  groups: ReadonlyMap<string, Box>;
}>;
type CoreLayout = Omit<SceneLayout, "groups">;

export const NARROW_WIDTH = 560;
const CARD = { w: 136, maxW: 280, h: 50, tagRow: 18, rowGap: 12 };
const TREE = { w: 150, h: 42 };
const REGION_PAD = 14;
const PAD = 16;

const center = (box: Box): Point => ({
  x: box.x + box.w / 2,
  y: box.y + box.h / 2,
});

function curve(from: Point, to: Point, vertical: boolean): Point[] {
  const mid = vertical ? (from.y + to.y) / 2 : (from.x + to.x) / 2;
  const c1 = vertical ? { x: from.x, y: mid } : { x: mid, y: from.y };
  const c2 = vertical ? { x: to.x, y: mid } : { x: mid, y: to.y };
  return sample(from, c1, c2, to);
}

function sample(a: Point, b: Point, c: Point, d: Point): Point[] {
  const count = 16;
  return Array.from({ length: count + 1 }, (_, index) => {
    const t = index / count;
    const u = 1 - t;
    const mix = (axis: "x" | "y") =>
      u ** 3 * a[axis] +
      3 * u * u * t * b[axis] +
      3 * u * t * t * c[axis] +
      t ** 3 * d[axis];
    return { x: mix("x"), y: mix("y") };
  });
}

/** Connects two boxes through their facing sides. */
function connect(a: Box, b: Box, preferVertical: boolean): Point[] {
  const ca = center(a);
  const cb = center(b);
  const sideBySide = b.x >= a.x + a.w || a.x >= b.x + b.w;
  const stacked = b.y >= a.y + a.h || a.y >= b.y + b.h;
  if (stacked && (preferVertical || !sideBySide)) {
    const down = cb.y > ca.y;
    return curve(
      { x: ca.x, y: down ? a.y + a.h : a.y },
      { x: cb.x, y: down ? b.y : b.y + b.h },
      true,
    );
  }
  const right = cb.x > ca.x;
  return curve(
    { x: right ? a.x + a.w : a.x, y: ca.y },
    { x: right ? b.x : b.x + b.w, y: cb.y },
    false,
  );
}

/** The first tag shares the title row if both fit. */
export function tagFits({ title, tags }: SceneNode, width: number) {
  return (
    !tags?.length ||
    54 + textWidth(title, 15.6) + 12 + textWidth(tags[0]!, 13) <= width + 1
  );
}

/** Tags that do not share the title row get their own row. */
function cardHeight(node: SceneNode, width = Infinity) {
  const below = (node.tags?.length ?? 0) - (tagFits(node, width) ? 1 : 0);
  return CARD.h + (below > 0 ? CARD.tagRow : 0);
}

/** Extra height of a status that may use several lines. */
function wrapRoom({ status, wrapStatus }: SceneNode, width: number) {
  if (!wrapStatus) return 0;
  // Padding, border and the dot of a healthy card.
  const room = width - 40;
  let lines = 1;
  let used = 0;
  for (const word of status.split(" ")) {
    const size = textWidth(word, 13);
    const space = used ? textWidth(" ", 13) : 0;
    if (used + space + size <= room) {
      used += space + size;
      continue;
    }
    if (used) lines += 1;
    // A word longer than the card breaks anywhere.
    lines += Math.max(0, Math.ceil(size / room) - 1);
    used = size % room;
  }
  return (lines - 1) * CARD.tagRow;
}

/**
 * Room for the whole title and the tags. The status is left out, because it
 * changes with every step and the diagram should hold still. A scene with long
 * statuses asks for wider cards with `cardWidth`.
 */
function cardWidth({ title, tags }: SceneNode, minimum: number) {
  const [tag, ...more] = tags ?? [];
  const wanted = Math.max(
    54 + textWidth(title, 15.6) + (tag ? 12 + textWidth(tag, 13) : 0),
    more.length ? 30 + textWidth(more.join(", "), 13) : 0,
  );
  return Math.round(Math.min(CARD.maxW, Math.max(minimum, wanted)));
}

/** Width of a text in Be Vietnam Pro, a little on the safe side. */
export function textWidth(text: string, size: number) {
  let em = 0;
  for (const letter of text.normalize("NFD")) {
    if (/\p{M}/u.test(letter)) continue;
    em += /[mwMW]/.test(letter)
      ? 0.9
      : /[ijlrtfI.,:;'|!()[\]\s]/.test(letter)
        ? 0.36
        : /[A-ZĐ→]/.test(letter)
          ? 0.72
          : 0.61;
  }
  return em * size;
}

function connectAll(
  edges: readonly SceneEdge[],
  boxes: ReadonlyMap<string, Box>,
  preferVertical: boolean,
) {
  const lines = new Map<string, readonly Point[]>();
  for (const { id, from, to } of edges) {
    const a = boxes.get(from);
    const b = boxes.get(to);
    if (a && b) lines.set(id, connect(a, b, preferVertical));
  }
  return lines;
}

/** Sends lines that would run behind another card through the gaps instead. */
function avoidCards(
  lines: Map<string, readonly Point[]>,
  scene: Scene,
  boxes: ReadonlyMap<string, Box>,
) {
  let detours = 0;
  for (const { id, from, to } of scene.edges) {
    const a = boxes.get(from);
    const b = boxes.get(to);
    const line = lines.get(id);
    if (!a || !b || !line || b.y <= a.y + a.h) continue;
    const hidden = [...boxes].some(
      ([other, box]) =>
        other !== from &&
        other !== to &&
        line.some(
          ({ x, y }) =>
            x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h,
        ),
    );
    if (!hidden) continue;
    const shift = 3 + (detours % 3) * 3;
    detours += 1;
    lines.set(id, [
      { x: center(a).x, y: a.y + a.h },
      { x: center(a).x, y: a.y + a.h + shift },
      { x: b.x - shift, y: a.y + a.h + shift },
      { x: b.x - shift, y: b.y - shift },
      { x: center(b).x, y: b.y - shift },
      { x: center(b).x, y: b.y },
    ]);
  }
  return lines;
}

/**
 * An edge that skips a lane may run behind the cards between. It takes the free
 * rail above all cards instead and comes down in front of its target.
 */
function overCards(
  lines: Map<string, readonly Point[]>,
  scene: Scene,
  boxes: ReadonlyMap<string, Box>,
) {
  for (const { id, from, to } of scene.edges) {
    const a = boxes.get(from);
    const b = boxes.get(to);
    const line = lines.get(id);
    if (!a || !b || !line || b.x < a.x + a.w) continue;
    const hidden = [...boxes].some(
      ([other, box]) =>
        other !== from &&
        other !== to &&
        line.some(
          ({ x, y }) =>
            x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h,
        ),
    );
    if (!hidden) continue;
    const out = a.x + a.w + 14;
    const down = b.x - 18;
    lines.set(id, [
      { x: a.x + a.w, y: center(a).y },
      { x: out, y: center(a).y },
      { x: out, y: 4 },
      { x: down, y: 4 },
      { x: down, y: center(b).y },
      { x: b.x, y: center(b).y },
    ]);
  }
  return lines;
}

function layoutLanes(
  scene: Scene,
  available: number,
  phone: boolean,
  compact: boolean,
): CoreLayout {
  const lanes = new Map<number, SceneNode[]>();
  for (const node of scene.nodes) {
    const lane = node.lane ?? 0;
    lanes.set(lane, [...(lanes.get(lane) ?? []), node]);
  }
  const order = [...lanes.keys()].sort((a, b) => a - b);
  const position = new Map(order.map((lane, index) => [lane, index]));
  const smallest = scene.cardWidth ?? CARD.w;
  const widths = order.map((lane) =>
    Math.max(...lanes.get(lane)!.map((node) => cardWidth(node, smallest))),
  );
  const laneOf = new Map(
    scene.nodes.map(({ id, lane }) => [id, position.get(lane ?? 0)!]),
  );
  // Each gap gets the room that the labels crossing it need.
  const rooms = order.slice(1).map((_, index) =>
    Math.max(
      40,
      ...scene.edges.map(({ from, to, label }) => {
        const a = laneOf.get(from) ?? 0;
        const b = laneOf.get(to) ?? 0;
        return label && Math.min(a, b) === index && Math.abs(a - b) === 1
          ? textWidth(label, 13) + 32
          : 0;
      }),
    ),
  );
  const cardsWidth = widths.reduce((sum, width) => sum + width, 0);
  const minimum =
    cardsWidth + rooms.reduce((sum, room) => sum + room, 0) + PAD * 2;
  const narrow = minimum > available && phone;
  const heightOf = (node: SceneNode, width: number) =>
    cardHeight(node, width) + (phone ? wrapRoom(node, width) : 0);
  const boxes = new Map<string, Box>();
  const laneLabels: (Point & { text: string })[] = [];
  const cardH = Math.max(
    CARD.h,
    ...scene.nodes.map((node) =>
      heightOf(node, widths[position.get(node.lane ?? 0)!]!),
    ),
  );
  const rowGap = compact ? 7 : CARD.rowGap;
  const rowHeight = cardH + rowGap;
  const grouped = Boolean(scene.groups?.some(({ title }) => title));
  const head = scene.lanes?.length || grouped ? (compact ? 22 : 28) : 0;
  // A titled group that starts on a lower row needs room for its title.
  const rowOf = new Map(scene.nodes.map(({ id, row }) => [id, row ?? 0]));
  const titleRows = (scene.groups ?? [])
    .filter(({ title }) => title)
    .map(({ nodes }) => Math.min(...nodes.map((id) => rowOf.get(id) ?? 0)))
    .filter((row) => row > 0);
  const offsetOf = (row: number) =>
    34 * new Set(titleRows.filter((start) => start <= row)).size;

  if (narrow) {
    const inner = available - PAD * 2;
    // Names decide how many cards share a line. A long status may be cut.
    const cardW = Math.min(
      inner,
      Math.max(
        104,
        ...scene.nodes.map(({ title }) => 54 + textWidth(title, 15.6)),
      ),
    );
    const most = Math.max(1, Math.floor((inner + 12) / (cardW + 12)));
    const lines = scene.keepRows
      ? [...new Set(scene.nodes.map(({ row }) => row ?? 0))]
          .sort((a, b) => a - b)
          .map((row) => ({
            text: undefined,
            nodes: scene.nodes.filter((node) => (node.row ?? 0) === row),
          }))
      : order.map((lane) => ({
          text: scene.lanes?.[lane],
          nodes: lanes.get(lane)!,
        }));
    const between = grouped ? 50 : 32;
    let y = PAD + (grouped ? 14 : 0);
    for (const { text, nodes } of lines) {
      if (text) {
        laneLabels.push({ text, x: PAD, y: y + 12 });
        y += head;
      }
      // Labelled steps need the room between cards, so they go one per line.
      const ids = new Set(nodes.map(({ id }) => id));
      const steps =
        nodes.length > 1 &&
        scene.edges.some(
          ({ from, to, label }) => label && ids.has(from) && ids.has(to),
        );
      const perRow = steps ? 1 : most;
      const lineGap = steps ? 30 : 12;
      // Rows become columns while they fit, and wrap like the others if not.
      const rows = nodes.map(({ row }) => row);
      const slots = Math.max(
        nodes.length,
        ...scene.nodes.map(({ row }) => (row ?? 0) + 1),
      );
      const fixed =
        !scene.keepRows &&
        !steps &&
        rows.every((row) => row !== undefined) &&
        (inner - (slots - 1) * 12) / slots >= cardW;
      const columns = fixed ? slots : Math.min(nodes.length, perRow);
      const w = Math.min(
        Math.max(cardW, 172),
        (inner - (columns - 1) * 12) / columns,
      );
      const used = columns * w + (columns - 1) * 12;
      const lineHeight = Math.max(...nodes.map((node) => heightOf(node, w)));
      nodes.forEach((node, index) => {
        const column = fixed ? (node.row ?? 0) : index % perRow;
        const line = fixed ? 0 : Math.floor(index / perRow);
        boxes.set(node.id, {
          x: PAD + (inner - used) / 2 + column * (w + 12),
          y: y + line * (lineHeight + lineGap),
          w,
          h: heightOf(node, w),
        });
      });
      const count = fixed ? 1 : Math.ceil(nodes.length / perRow);
      y += count * lineHeight + (count - 1) * lineGap + between;
    }
    return {
      narrow,
      width: available,
      height: y - between + PAD,
      boxes,
      edges: avoidCards(connectAll(scene.edges, boxes, true), scene, boxes),
      laneLabels,
    };
  }

  const spare = Math.max(0, available - minimum) / Math.max(rooms.length, 1);
  const extra = Math.min(order.length > 2 ? 64 : 160, spare);
  const gaps = rooms.map((room) => room + extra);
  const contentWidth = cardsWidth + gaps.reduce((sum, gap) => sum + gap, 0);
  const left = Math.max(PAD, (available - contentWidth) / 2);
  const slots = Math.max(
    1,
    ...order.map((lane) => {
      const nodes = lanes.get(lane)!;
      return Math.max(nodes.length, ...nodes.map(({ row }) => (row ?? 0) + 1));
    }),
  );
  const contentHeight = slots * rowHeight - rowGap + offsetOf(slots);
  let x = left;
  order.forEach((lane, column) => {
    const nodes = lanes.get(lane)!;
    const w = widths[column]!;
    const text = scene.lanes?.[lane];
    if (text) laneLabels.push({ text, x, y: PAD + 12 });
    const stacked = nodes.length * rowHeight - rowGap;
    nodes.forEach((node, index) => {
      const h = heightOf(node, w);
      const slot =
        node.row === undefined
          ? (contentHeight - stacked) / 2 + index * rowHeight
          : node.row * rowHeight + offsetOf(node.row);
      boxes.set(node.id, {
        x,
        y: PAD + head + slot + (cardH - h) / 2,
        w,
        h,
      });
    });
    x += w + (gaps[column] ?? 0);
  });
  return {
    narrow,
    width: Math.max(available, contentWidth + PAD * 2),
    height: contentHeight + head + PAD * 2,
    boxes,
    edges: overCards(connectAll(scene.edges, boxes, false), scene, boxes),
    laneLabels,
  };
}

/** Nodes arrive in preorder. Edges point from a parent to a child. */
function layoutTree(
  scene: Scene,
  available: number,
  phone: boolean,
): CoreLayout {
  const treeW = Math.max(
    TREE.w,
    ...scene.nodes.map((node) => cardWidth(node, TREE.w)),
  );
  const depth = Math.max(0, ...scene.nodes.map(({ lane }) => lane ?? 0));
  const narrow = phone;
  const boxes = new Map<string, Box>();
  const step = narrow
    ? Math.min(22, (available - PAD * 2 - 110) / Math.max(depth, 1))
    : treeW + 40;
  const contentWidth = narrow ? available - PAD * 2 : depth * step + treeW;
  const left = Math.max(PAD, (available - contentWidth) / 2);
  let row = -1;
  let previousLane = -1;
  for (const node of scene.nodes) {
    const lane = node.lane ?? 0;
    // A first child sits beside its parent in the wide form.
    if (narrow || lane <= previousLane || row < 0) row += 1;
    previousLane = lane;
    const x = left + lane * step;
    boxes.set(node.id, {
      x,
      y: PAD + row * (TREE.h + 10),
      w: narrow ? Math.min(220, available - PAD - x) : treeW,
      h: TREE.h,
    });
  }
  const lines = new Map<string, readonly Point[]>();
  for (const { id, from, to } of scene.edges) {
    const a = boxes.get(from);
    const b = boxes.get(to);
    if (!a || !b) continue;
    if (!narrow) {
      const start = { x: a.x + a.w, y: center(a).y };
      const mid = start.x + 20;
      const end = { x: b.x, y: center(b).y };
      lines.set(id, [start, { x: mid, y: start.y }, { x: mid, y: end.y }, end]);
    } else {
      const x = a.x + Math.min(12, step / 2);
      lines.set(id, [
        { x, y: a.y + a.h },
        { x, y: center(b).y },
        { x: b.x, y: center(b).y },
      ]);
    }
  }
  return {
    narrow,
    width: Math.max(available, contentWidth + PAD * 2),
    height: (row + 1) * (TREE.h + 10) - 10 + PAD * 2,
    boxes,
    edges: lines,
    laneLabels: [],
  };
}

/**
 * Gaps between neighbouring cards. The roomy form spaces them evenly. The
 * compact form gives each gap only what its label needs, and lifts the longest
 * labels above the cards until the line fits. A line that cannot fit scrolls,
 * so its labels stay where they are.
 */
function spaceCards(
  labels: readonly number[],
  room: number,
  compact: boolean,
): Readonly<{ gaps: readonly number[]; lifted: ReadonlySet<number> }> {
  const none: ReadonlySet<number> = new Set();
  if (!compact) {
    const least = Math.max(
      40,
      ...labels.map((length) => (length ? length + 34 : 0)),
    );
    const even = room / Math.max(labels.length, 1);
    const gap = Math.min(Math.max(130, least), Math.max(least, even));
    return { gaps: labels.map(() => gap), lifted: none };
  }
  const needs = (lifted: ReadonlySet<number>) =>
    labels.map((length, index) =>
      length && !lifted.has(index) ? Math.max(40, length + 28) : 32,
    );
  const byLength = labels
    .map((length, index) => ({ length, index }))
    .filter(({ length }) => length)
    .sort((a, b) => b.length - a.length || a.index - b.index)
    .map(({ index }) => index);
  for (let count = 0; count <= byLength.length; count += 1) {
    const lifted = new Set(byLength.slice(0, count));
    const gaps = needs(lifted);
    const spare = room - gaps.reduce((sum, gap) => sum + gap, 0);
    if (spare >= 0)
      return {
        gaps: gaps.map((gap) => gap + Math.min(40, spare / gaps.length)),
        lifted,
      };
  }
  return { gaps: needs(none), lifted: none };
}

/**
 * Cards sit in one line and plug into network bars. Storage (cards with
 * lane 99) goes after the bars. Narrow diagrams swap the two axes.
 */
export const STORAGE_LANE = 99;
function layoutBus(
  scene: Scene,
  available: number,
  phone: boolean,
  compact: boolean,
): CoreLayout {
  const regions = new Map<string, readonly Box[]>();
  const widths = new Map(
    scene.nodes
      .filter(({ shape }) => shape !== "bus")
      .map((node) => [node.id, cardWidth(node, scene.cardWidth ?? CARD.w)]),
  );
  const buses = scene.nodes.filter(({ shape }) => shape === "bus");
  const stores = scene.nodes.filter(
    ({ shape, lane }) => shape !== "bus" && lane === STORAGE_LANE,
  );
  const cards = scene.nodes
    .filter(({ shape, lane }) => shape !== "bus" && lane !== STORAGE_LANE)
    .map((node, index) => ({ node, index }))
    .sort(
      (a, b) => (a.node.lane ?? 0) - (b.node.lane ?? 0) || a.index - b.index,
    )
    .map(({ node }) => node);
  const boxes = new Map<string, Box>();
  const lines = new Map<string, readonly Point[]>();
  const column = new Map(cards.map(({ id }, index) => [id, index]));
  const busIndex = new Map(buses.map(({ id }, index) => [id, index]));
  const storeIds = new Set(stores.map(({ id }) => id));
  const usersOf = (id: string) =>
    scene.edges.flatMap(({ from, to }) =>
      to === id ? [from] : from === id ? [to] : [],
    );
  /** How many columns an edge crosses. Zero when it leaves the line. */
  const distanceOf = ({ from, to }: SceneEdge) => {
    const a = column.get(from);
    const b = column.get(to);
    return a === undefined || b === undefined ? 0 : Math.abs(a - b);
  };
  const longest = Math.max(0, ...scene.edges.map(distanceOf));
  const minimum = cards.reduce((total, { id }, index) => {
    const near = scene.edges.filter(
      (edge) =>
        distanceOf(edge) === 1 &&
        Math.max(column.get(edge.from)!, column.get(edge.to)!) === index,
    );
    const label = Math.max(
      0,
      ...near.map(({ label }) => textWidth(label ?? "", 13)),
    );
    return total + widths.get(id)! + (index ? Math.max(36, label + 28) : 0);
  }, PAD * 2);
  const narrow = phone && minimum > available;
  const busGap = 32;
  /** Members in line order, joined into runs when nobody stands between. */
  const runsOf = (id: string) => {
    const columns = usersOf(id)
      .flatMap((user) => column.get(user) ?? [])
      .sort((a, b) => a - b);
    const runs: [number, number][] = [];
    for (const index of columns) {
      const run = runs.at(-1);
      if (run && index === run[1] + 1) run[1] = index;
      else runs.push([index, index]);
    }
    return runs.map(([from, to]) => [cards[from]!.id, cards[to]!.id] as const);
  };

  if (narrow) {
    const gutter = longest > 1 || stores.length ? 40 : 12;
    const busArea = buses.length ? 22 + buses.length * busGap : 0;
    const w = Math.max(
      104,
      Math.min(
        Math.max(220, ...widths.values()),
        available - PAD - 8 - gutter - busArea,
      ),
    );
    const x = PAD / 2 + gutter;
    let y = PAD;
    for (const node of [...cards, ...stores]) {
      const h = cardHeight(node, w);
      boxes.set(node.id, { x, y, w, h });
      y += h + 30;
    }
    buses.forEach(({ id }, index) => {
      const users = usersOf(id).flatMap((user) => boxes.get(user) ?? []);
      const top = users.length ? Math.min(...users.map((box) => box.y)) : PAD;
      const bottom = users.length
        ? Math.max(...users.map((box) => box.y + box.h))
        : PAD;
      boxes.set(id, {
        x: x + w + 22 + index * busGap,
        y: top,
        w: 28,
        h: Math.max(150, bottom - top),
      });
      const bar = boxes.get(id)!;
      const pad = Math.max(4, 10 - index * 3);
      regions.set(id, [
        { ...bar, y: bar.y - pad, h: bar.h + pad * 2 },
        ...runsOf(id).map(([first, last]) => {
          const a = boxes.get(first)!;
          const b = boxes.get(last)!;
          return {
            x: x - pad,
            y: a.y - pad,
            w: bar.x + bar.w - x + pad,
            h: b.y + b.h - a.y + pad * 2,
          };
        }),
      ]);
    });
    for (const { id, from, to } of scene.edges) {
      const a = boxes.get(from);
      const b = boxes.get(to);
      if (!a || !b) continue;
      const bus = busIndex.get(to);
      if (bus !== undefined) {
        const py = a.y + 18 + bus * 14;
        lines.set(id, [
          { x: a.x + a.w, y: py },
          { x: b.x + b.w / 2, y: py },
        ]);
        continue;
      }
      const down = b.y > a.y;
      const gap = down ? b.y - (a.y + a.h) : a.y - (b.y + b.h);
      if (gap <= 31) {
        lines.set(id, connect(a, b, true));
        continue;
      }
      const reach = Math.max(4, a.x - 10 - (gap / 92) * 9);
      const start = { x: a.x, y: center(a).y + 6 };
      const end = { x: b.x, y: center(b).y - 6 };
      lines.set(
        id,
        sample(
          start,
          { x: reach - 14, y: start.y },
          { x: reach - 14, y: end.y },
          end,
        ),
      );
    }
    const bottoms = [...boxes.values()].map((box) => box.y + box.h);
    const rights = [...boxes.values()].map((box) => box.x + box.w);
    return {
      narrow,
      width: Math.max(available, ...rights.map((right) => right + 8)),
      height: Math.max(0, ...bottoms) + PAD,
      boxes,
      edges: lines,
      laneLabels: [],
      regions,
    };
  }

  const cardsWidth = cards.reduce(
    (total, { id }) => total + widths.get(id)!,
    0,
  );
  const leftColumn = (edge: SceneEdge) =>
    Math.min(column.get(edge.from) ?? 0, column.get(edge.to) ?? 0);
  const { gaps, lifted } = spaceCards(
    cards
      .slice(1)
      .map((_, index) =>
        Math.max(
          0,
          ...scene.edges
            .filter(
              (edge) => distanceOf(edge) === 1 && leftColumn(edge) === index,
            )
            .map(({ label }) => textWidth(label ?? "", 13)),
        ),
      ),
    available - PAD * 2 - cardsWidth,
    compact,
  );
  const contentWidth = cardsWidth + gaps.reduce((sum, gap) => sum + gap, 0);
  const left = Math.max(PAD, (available - contentWidth) / 2);
  let nextX = left;
  cards.forEach(({ id }, index) => {
    boxes.set(id, { x: nextX, y: 0, w: widths.get(id)!, h: 0 });
    nextX += widths.get(id)! + (gaps[index] ?? 40);
  });

  // Edges over the cards. Where two overlap, the longer one runs higher.
  const arcs = scene.edges
    .filter((edge) => {
      const distance = distanceOf(edge);
      return distance > 1 || (distance === 1 && lifted.has(leftColumn(edge)));
    })
    .map((edge) => {
      const a = center(boxes.get(edge.from)!).x;
      const b = center(boxes.get(edge.to)!).x;
      const inset = a < b ? 12 : -12;
      return { edge, from: a + inset, to: b - inset, level: 0 };
    })
    .sort((a, b) => Math.abs(a.to - a.from) - Math.abs(b.to - b.from));
  arcs.forEach((arc, index) => {
    const below = arcs
      .slice(0, index)
      .filter(
        (other) =>
          Math.max(arc.from, arc.to) > Math.min(other.from, other.to) &&
          Math.min(arc.from, arc.to) < Math.max(other.from, other.to),
      );
    arc.level = Math.max(-1, ...below.map(({ level }) => level)) + 1;
  });
  const arcHeight = (level: number) => 28 + level * 24;
  const top =
    PAD +
    (arcs.length
      ? arcHeight(Math.max(...arcs.map(({ level }) => level))) + 6
      : 0);
  const cardBottom =
    top +
    Math.max(
      CARD.h,
      ...cards.map((node) => cardHeight(node, widths.get(node.id))),
    );
  for (const node of cards)
    boxes.set(node.id, {
      ...boxes.get(node.id)!,
      y: top,
      h: cardHeight(node, widths.get(node.id)),
    });
  buses.forEach(({ id }, index) => {
    const users = usersOf(id).flatMap((user) => boxes.get(user) ?? []);
    const from = users.length ? Math.min(...users.map((box) => box.x)) : left;
    const to = users.length
      ? Math.max(...users.map((box) => box.x + box.w))
      : left + CARD.w;
    boxes.set(id, {
      x: from,
      y: cardBottom + 14 + index * busGap,
      w: Math.max(CARD.w + 56, to - from),
      h: 26,
    });
    const bar = boxes.get(id)!;
    const pad = Math.max(4, REGION_PAD - index * 4);
    regions.set(id, [
      { ...bar, x: bar.x - pad, w: bar.w + pad * 2 },
      ...runsOf(id).map(([first, last]) => {
        const a = boxes.get(first)!;
        const b = boxes.get(last)!;
        return {
          x: a.x - pad,
          y: top - pad,
          w: b.x + b.w - a.x + pad * 2,
          h: bar.y + bar.h - top + pad,
        };
      }),
    ]);
  });
  const storeY = cardBottom + 14 + buses.length * busGap + 16;
  const taken = new Set<number>();
  for (const node of stores) {
    const wanted = column.get(usersOf(node.id)[0] ?? "") ?? 0;
    let slot = wanted;
    while (taken.has(slot)) slot += 1;
    taken.add(slot);
    const above = boxes.get(cards[slot]?.id ?? "");
    boxes.set(node.id, {
      x: above?.x ?? nextX + (slot - cards.length) * (CARD.maxW + 24),
      y: storeY,
      w: widths.get(node.id)!,
      h: cardHeight(node, widths.get(node.id)),
    });
  }
  for (const { id, from, to } of scene.edges) {
    const a = boxes.get(from);
    const b = boxes.get(to);
    if (!a || !b) continue;
    const bus = busIndex.get(to);
    if (bus !== undefined) {
      const x = a.x + 10;
      lines.set(id, [
        { x, y: a.y + a.h },
        // Along the lower edge, clear of the name of the network.
        { x, y: b.y + b.h - 1 },
      ]);
    } else if (storeIds.has(to)) {
      const x = a.x + a.w - 22;
      const end = { x: b.x + b.w - 22, y: b.y };
      lines.set(id, [
        { x, y: a.y + a.h },
        { x, y: end.y - 12 },
        { x: end.x, y: end.y - 12 },
        end,
      ]);
    } else lines.set(id, connect(a, b, false));
  }
  for (const { edge, from, to, level } of arcs) {
    // A curve reaches three quarters of the way to its control points.
    const rise = top - arcHeight(level) / 0.75;
    lines.set(
      edge.id,
      sample(
        { x: from, y: top },
        { x: from, y: rise },
        { x: to, y: rise },
        { x: to, y: top },
      ),
    );
  }
  const all = [...boxes.values()];
  return {
    narrow,
    width: Math.max(available, ...all.map((box) => box.x + box.w + PAD)),
    height: Math.max(0, ...all.map((box) => box.y + box.h)) + PAD,
    boxes,
    edges: lines,
    laneLabels: [],
    regions,
  };
}

function layoutCore(
  scene: Scene,
  available: number,
  phone: boolean,
  compact: boolean,
): CoreLayout {
  if (scene.layout === "tree") return layoutTree(scene, available, phone);
  if (scene.layout === "bus")
    return layoutBus(scene, available, phone, compact);
  return layoutLanes(scene, available, phone, compact);
}

export function layoutScene(
  scene: Scene,
  available: number,
  phone = available < NARROW_WIDTH,
  compact = false,
): SceneLayout {
  const core = layoutCore(scene, available, phone, compact);
  const groups = new Map<string, Box>();
  for (const { id, title, nodes } of scene.groups ?? []) {
    const boxes = nodes.flatMap((node) => core.boxes.get(node) ?? []);
    if (!boxes.length) continue;
    const pad = 10;
    const x = Math.min(...boxes.map((box) => box.x)) - pad;
    const y = Math.min(...boxes.map((box) => box.y)) - (title ? 28 : pad);
    groups.set(id, {
      x,
      y,
      w: Math.max(
        Math.max(...boxes.map((box) => box.x + box.w)) + pad - x,
        title ? textWidth(title, 13) + 24 : 0,
      ),
      h: Math.max(...boxes.map((box) => box.y + box.h)) + pad - y,
    });
  }
  return { ...core, groups };
}

/** Names are 15px and notes 13px, so this keeps them above 14px and 12px. */
export const MIN_SCALE = 0.935;
export const MAX_SCALE = 1.75;
/** Fitting never enlarges: a small diagram keeps its natural size. */
const SCALES = [1, 0.965, MIN_SCALE];

/**
 * Picks the largest scale at which the whole scene is visible. A line of cards
 * that is still too wide at the smallest scale is packed closer instead.
 */
export function fitScene(
  scene: Scene,
  width: number,
  height: number,
): Readonly<{ layout: SceneLayout; scale: number }> {
  const phone = width < NARROW_WIDTH;
  const at = (scale: number, compact: boolean) =>
    layoutScene(scene, Math.floor(width / scale), phone, compact);
  for (const compact of [false, true]) {
    for (const scale of SCALES) {
      const layout = at(scale, compact);
      if (layout.width * scale <= width && layout.height * scale <= height)
        return { layout, scale };
    }
  }
  // It scrolls. Packing is only worth it if it saves one direction.
  const roomy = at(MIN_SCALE, false);
  const packed = at(MIN_SCALE, true);
  const helps =
    packed.width * MIN_SCALE <= width && roomy.width * MIN_SCALE > width;
  return { layout: helps ? packed : roomy, scale: MIN_SCALE };
}

/** Shrinks the scene, below readable size if need be, until all of it shows. */
export function fitWhole(
  scene: Scene,
  width: number,
  height: number,
): Readonly<{ layout: SceneLayout; scale: number }> {
  const phone = width < NARROW_WIDTH;
  let scale = 1;
  for (;;) {
    for (const compact of [false, true]) {
      const layout = layoutScene(
        scene,
        Math.floor(width / scale),
        phone,
        compact,
      );
      const fits = Math.min(width / layout.width, height / layout.height);
      if (fits >= scale) return { layout, scale };
      if (scale < 0.2) return { layout, scale: fits };
    }
    scale *= 0.96;
  }
}

/** Follows drawn edges between nodes. A missing edge stops halfway. */
export function routeFlow(
  scene: Scene,
  layout: SceneLayout,
  path: readonly string[],
): readonly Point[] {
  const points: Point[] = [];
  for (let index = 1; index < path.length; index += 1) {
    const from = path[index - 1]!;
    const to = path[index]!;
    const edge = scene.edges.find(
      (item) =>
        (item.from === from && item.to === to) ||
        (item.from === to && item.to === from),
    );
    const line = edge && layout.edges.get(edge.id);
    if (line) {
      points.push(...(edge.from === from ? line : [...line].reverse()));
      continue;
    }
    const a = layout.boxes.get(from);
    const b = layout.boxes.get(to);
    if (!a || !b) break;
    const straight = connect(a, b, layout.narrow);
    points.push(...straight.slice(0, Math.ceil(straight.length / 2)));
    break;
  }
  return points;
}

export function pathData(points: readonly Point[]) {
  return points
    .map(
      ({ x, y }, index) =>
        `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`,
    )
    .join(" ");
}
