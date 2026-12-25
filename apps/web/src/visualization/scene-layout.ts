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
}>;

const NARROW_WIDTH = 560;
const CARD = { w: 152, h: 62, tagRow: 24 };
const TREE = { w: 156, h: 40 };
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

function cardHeight(node: SceneNode) {
  return CARD.h + (node.tags?.length ? CARD.tagRow : 0);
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

function layoutLanes(scene: Scene, available: number): SceneLayout {
  const lanes = new Map<number, SceneNode[]>();
  for (const node of scene.nodes) {
    const lane = node.lane ?? 0;
    lanes.set(lane, [...(lanes.get(lane) ?? []), node]);
  }
  const order = [...lanes.keys()].sort((a, b) => a - b);
  const laneCount = Math.max(order.length, 1);
  const minimum = laneCount * CARD.w + (laneCount - 1) * 44 + PAD * 2;
  const narrow = minimum > available && available < NARROW_WIDTH;
  const boxes = new Map<string, Box>();
  const laneLabels: (Point & { text: string })[] = [];
  const rowHeight =
    Math.max(CARD.h, ...scene.nodes.map((node) => cardHeight(node))) + 20;
  const titled = Boolean(scene.lanes?.length);
  const head = titled ? 26 : 0;

  if (narrow) {
    const inner = available - PAD * 2;
    const perRow = Math.max(1, Math.floor((inner + 12) / (124 + 12)));
    let y = PAD;
    for (const lane of order) {
      const nodes = lanes.get(lane)!;
      const text = scene.lanes?.[lane];
      if (text) {
        laneLabels.push({ text, x: PAD, y: y + 12 });
        y += head;
      }
      const fixed = nodes.some(({ row }) => row !== undefined);
      const slots = fixed
        ? Math.max(
            ...scene.nodes.map(({ row }) => (row ?? 0) + 1),
            nodes.length,
          )
        : Math.min(nodes.length, perRow);
      const w = Math.min(CARD.w, (inner - (slots - 1) * 12) / slots);
      const used = slots * w + (slots - 1) * 12;
      const lineHeight = Math.max(...nodes.map((node) => cardHeight(node)));
      nodes.forEach((node, index) => {
        const column = fixed ? (node.row ?? 0) : index % perRow;
        const line = fixed ? 0 : Math.floor(index / perRow);
        boxes.set(node.id, {
          x: PAD + (inner - used) / 2 + column * (w + 12),
          y: y + line * (lineHeight + 12),
          w,
          h: cardHeight(node),
        });
      });
      const lines = fixed ? 1 : Math.ceil(nodes.length / perRow);
      y += lines * lineHeight + (lines - 1) * 12 + 38;
    }
    return {
      narrow,
      width: available,
      height: y - 38 + PAD,
      boxes,
      edges: avoidCards(connectAll(scene.edges, boxes, true), scene, boxes),
      laneLabels,
    };
  }

  const gap = Math.min(
    laneCount > 2 ? 120 : 280,
    Math.max(
      44,
      (available - PAD * 2 - laneCount * CARD.w) / Math.max(laneCount - 1, 1),
    ),
  );
  const contentWidth = laneCount * CARD.w + (laneCount - 1) * gap;
  const left = Math.max(PAD, (available - contentWidth) / 2);
  const slots = Math.max(
    1,
    ...order.map((lane) => {
      const nodes = lanes.get(lane)!;
      return Math.max(
        nodes.length,
        ...nodes.map(({ row }) => Math.ceil((row ?? 0) + 1)),
      );
    }),
  );
  const contentHeight = slots * rowHeight - 20;
  order.forEach((lane, column) => {
    const nodes = lanes.get(lane)!;
    const x = left + column * (CARD.w + gap);
    const text = scene.lanes?.[lane];
    if (text) laneLabels.push({ text, x, y: PAD + 12 });
    const stacked = nodes.length * rowHeight - 20;
    nodes.forEach((node, index) => {
      const h = cardHeight(node);
      const slot =
        node.row === undefined
          ? (contentHeight - stacked) / 2 + index * rowHeight
          : node.row * rowHeight;
      boxes.set(node.id, {
        x,
        y: PAD + head + slot + (rowHeight - 20 - h) / 2,
        w: CARD.w,
        h,
      });
    });
  });
  return {
    narrow,
    width: Math.max(available, contentWidth + PAD * 2),
    height: contentHeight + head + PAD * 2,
    boxes,
    edges: connectAll(scene.edges, boxes, false),
    laneLabels,
  };
}

/** Nodes arrive in preorder. Edges point from a parent to a child. */
function layoutTree(scene: Scene, available: number): SceneLayout {
  const depth = Math.max(0, ...scene.nodes.map(({ lane }) => lane ?? 0));
  const narrow = available < NARROW_WIDTH;
  const boxes = new Map<string, Box>();
  const step = narrow
    ? Math.min(22, (available - PAD * 2 - 110) / Math.max(depth, 1))
    : TREE.w + 40;
  const contentWidth = narrow ? available - PAD * 2 : depth * step + TREE.w;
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
      w: narrow ? Math.min(190, available - PAD - x) : TREE.w,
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
 * Cards sit in one line and plug into network bars. Storage (cards with
 * lane 99) goes after the bars. Narrow diagrams swap the two axes.
 */
export const STORAGE_LANE = 99;
function layoutBus(scene: Scene, available: number): SceneLayout {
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
  const longest = Math.max(
    0,
    ...scene.edges.map(({ from, to }) => {
      const a = column.get(from);
      const b = column.get(to);
      return a === undefined || b === undefined ? 0 : Math.abs(a - b);
    }),
  );
  const minimum = cards.length * (CARD.w + 28) + PAD * 2;
  const narrow = available < NARROW_WIDTH && minimum > available;
  const busGap = 40;

  if (narrow) {
    const gutter = longest > 1 || stores.length ? 40 : 12;
    const busArea = buses.length ? 22 + buses.length * busGap : 0;
    const w = Math.max(
      104,
      Math.min(176, available - PAD - 8 - gutter - busArea),
    );
    const x = PAD / 2 + gutter;
    let y = PAD;
    for (const node of [...cards, ...stores]) {
      const h = cardHeight(node);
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
    };
  }

  // Labels between neighbours need room, about 7.4px per monospace character.
  const labelGap = Math.max(
    40,
    ...scene.edges.map(({ from, to, label }) => {
      const a = column.get(from);
      const b = column.get(to);
      return label &&
        a !== undefined &&
        b !== undefined &&
        Math.abs(a - b) === 1
        ? label.length * 7.4 + 34
        : 0;
    }),
  );
  const gap = Math.min(
    Math.max(88, labelGap),
    Math.max(
      labelGap,
      (available - PAD * 2 - cards.length * CARD.w) /
        Math.max(cards.length - 1, 1),
    ),
  );
  const contentWidth = cards.length * (CARD.w + gap) - gap;
  const left = Math.max(PAD, (available - contentWidth) / 2);
  const top = PAD + (longest > 1 ? 26 + longest * 12 : 0);
  const cardBottom =
    top + Math.max(CARD.h, ...cards.map((node) => cardHeight(node)));
  cards.forEach((node, index) => {
    boxes.set(node.id, {
      x: left + index * (CARD.w + gap),
      y: top,
      w: CARD.w,
      h: cardHeight(node),
    });
  });
  buses.forEach(({ id }, index) => {
    const users = usersOf(id).flatMap((user) => boxes.get(user) ?? []);
    const from = users.length ? Math.min(...users.map((box) => box.x)) : left;
    const to = users.length
      ? Math.max(...users.map((box) => box.x + box.w))
      : left + CARD.w;
    boxes.set(id, {
      x: from,
      y: cardBottom + 40 + index * busGap,
      w: Math.max(CARD.w + 48, to - from),
      h: 28,
    });
  });
  const storeY = cardBottom + 40 + buses.length * busGap + 24;
  const taken = new Set<number>();
  for (const node of stores) {
    const wanted = column.get(usersOf(node.id)[0] ?? "") ?? 0;
    let slot = wanted;
    while (taken.has(slot)) slot += 1;
    taken.add(slot);
    boxes.set(node.id, {
      x: left + slot * (CARD.w + gap),
      y: storeY,
      w: CARD.w,
      h: cardHeight(node),
    });
  }
  for (const { id, from, to } of scene.edges) {
    const a = boxes.get(from);
    const b = boxes.get(to);
    if (!a || !b) continue;
    const bus = busIndex.get(to);
    if (bus !== undefined) {
      const x = a.x + 26 + (bus % 6) * 14;
      lines.set(id, [
        { x, y: a.y + a.h },
        { x, y: b.y + b.h / 2 },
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
    } else {
      const distance = Math.abs(
        (column.get(from) ?? 0) - (column.get(to) ?? 0),
      );
      if (distance <= 1) lines.set(id, connect(a, b, false));
      else {
        const rise = top - 16 - distance * 12;
        const start = { x: center(a).x + 12, y: a.y };
        const end = { x: center(b).x - 12, y: b.y };
        lines.set(
          id,
          sample(start, { x: start.x, y: rise }, { x: end.x, y: rise }, end),
        );
      }
    }
  }
  const all = [...boxes.values()];
  return {
    narrow,
    width: Math.max(available, ...all.map((box) => box.x + box.w + PAD)),
    height: Math.max(0, ...all.map((box) => box.y + box.h)) + PAD,
    boxes,
    edges: lines,
    laneLabels: [],
  };
}

export function layoutScene(scene: Scene, available: number): SceneLayout {
  if (scene.layout === "tree") return layoutTree(scene, available);
  if (scene.layout === "bus") return layoutBus(scene, available);
  return layoutLanes(scene, available);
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
