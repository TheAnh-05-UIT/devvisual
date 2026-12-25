import { describe, expect, it } from "vitest";
import type { Scene, SceneNode } from "./scene";
import { layoutScene, routeFlow, type SceneLayout } from "./scene-layout";

const node = (id: string, extra: Partial<SceneNode> = {}): SceneNode => ({
  id,
  icon: "box",
  title: id,
  status: "ok",
  tone: "ok",
  explanation: "",
  ...extra,
});
const scene = (value: Partial<Scene>): Scene => ({
  layout: "lanes",
  nodes: [],
  edges: [],
  flows: [],
  narration: "",
  ...value,
});
const link = (from: string, to: string) => ({
  id: `${from}-${to}`,
  from,
  to,
  description: "",
});

function expectNoOverlap({ boxes, width, height }: SceneLayout) {
  const all = [...boxes];
  for (const [id, a] of all) {
    expect(a.x, id).toBeGreaterThanOrEqual(0);
    expect(a.x + a.w, id).toBeLessThanOrEqual(width);
    expect(a.y + a.h, id).toBeLessThanOrEqual(height);
    for (const [other, b] of all) {
      if (id === other) continue;
      const apart =
        a.x + a.w <= b.x ||
        b.x + b.w <= a.x ||
        a.y + a.h <= b.y ||
        b.y + b.h <= a.y;
      expect(apart, `${id} overlaps ${other}`).toBe(true);
    }
  }
}

const lanes = scene({
  lanes: ["A", "B", "C"],
  nodes: [
    node("a", { lane: 0 }),
    ...["b1", "b2", "b3", "b4"].map((id) => node(id, { lane: 1 })),
    node("c", { lane: 2, tags: ["tag"] }),
  ],
  edges: [link("a", "b1"), link("b1", "c")],
});
const tree = scene({
  layout: "tree",
  nodes: [
    node("/", { lane: 0 }),
    node("/a", { lane: 1 }),
    node("/a/b", { lane: 2 }),
    node("/c", { lane: 1 }),
  ],
  edges: [link("/", "/a"), link("/a", "/a/b"), link("/", "/c")],
});
const bus = scene({
  layout: "bus",
  nodes: [
    node("host", { lane: 0 }),
    node("web", { lane: 1 }),
    node("api", { lane: 2 }),
    node("db", { lane: 3 }),
    node("front", { shape: "bus" }),
    node("back", { shape: "bus" }),
    node("data", { lane: 99 }),
  ],
  edges: [
    link("host", "web"),
    link("web", "front"),
    link("api", "front"),
    link("api", "back"),
    link("db", "back"),
    link("db", "data"),
    link("web", "db"),
  ],
});

describe("layoutScene", () => {
  it.each([
    ["lanes", lanes],
    ["tree", tree],
    ["bus", bus],
  ] as const)("keeps %s nodes apart at every width", (_name, value) => {
    for (const width of [288, 358, 640, 1000]) {
      const layout = layoutScene(value, width);
      expect(layout.boxes.size).toBe(value.nodes.length);
      expect(layout.edges.size).toBe(value.edges.length);
      expectNoOverlap(layout);
      if (width < 560) expect(layout.width).toBe(width);
    }
  });

  it("is deterministic", () => {
    expect(layoutScene(bus, 900)).toEqual(layoutScene(bus, 900));
  });
});

describe("routeFlow", () => {
  it("follows an edge backwards and joins the next one", () => {
    const layout = layoutScene(bus, 1000);
    const points = routeFlow(bus, layout, ["web", "front", "api"]);
    const web = layout.boxes.get("web")!;
    const api = layout.boxes.get("api")!;
    expect(points[0]!.y).toBe(web.y + web.h);
    expect(points.at(-1)!.y).toBe(api.y + api.h);
    expect(points.at(-1)!.x).toBeGreaterThan(api.x);
  });

  it("stops halfway when nothing connects the two nodes", () => {
    const layout = layoutScene(bus, 1000);
    const points = routeFlow(bus, layout, ["host", "db"]);
    const db = layout.boxes.get("db")!;
    expect(points.at(-1)!.x).toBeLessThan(db.x);
  });
});

it("keeps narrow lines out from behind unrelated cards", () => {
  const files = ["a", "b", "c", "d", "e"];
  const { boxes, edges, narrow } = layoutScene(
    scene({
      nodes: [
        node("user", { lane: 0 }),
        ...files.map((id) => node(id, { lane: 1 })),
      ],
      edges: files.map((id) => link("user", id)),
    }),
    340,
  );
  expect(narrow).toBe(true);
  for (const file of files)
    for (const { x, y } of edges.get(`user-${file}`)!)
      for (const [id, box] of boxes)
        if (id !== file && id !== "user")
          expect(
            x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h,
            `${file} behind ${id}`,
          ).toBe(false);
});
