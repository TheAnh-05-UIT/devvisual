import {
  AppWindow,
  Box,
  Boxes,
  Cog,
  Cylinder,
  Database,
  Disc3,
  File,
  Folder,
  GitCommitHorizontal,
  Hash,
  Maximize,
  Minus,
  Network,
  Package,
  Plus,
  Server,
  SquareTerminal,
  TriangleAlert,
  User,
  X,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { Scene, SceneIcon } from "./scene";
import {
  fitScene,
  fitWhole,
  MAX_SCALE,
  MIN_SCALE,
  NARROW_WIDTH,
  pathData,
  routeFlow,
  tagFits,
  textWidth,
  type SceneLayout,
} from "./scene-layout";

const ICONS: Record<SceneIcon, typeof Box> = {
  browser: AppWindow,
  box: Box,
  commit: GitCommitHorizontal,
  container: Package,
  counter: Hash,
  database: Database,
  file: File,
  folder: Folder,
  image: Disc3,
  network: Network,
  process: Cog,
  registry: Boxes,
  server: Server,
  terminal: SquareTerminal,
  user: User,
  volume: Cylinder,
};

/** Measures the border box, which scrollbars do not change. */
function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 720, height: 420 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = element;
      if (width && height)
        setSize((old) =>
          old.width === width && old.height === height
            ? old
            : { width, height },
        );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

const ZOOM_BOX = { w: 190, h: 44 };
const CORNERS = [
  "bottom-right",
  "top-right",
  "bottom-left",
  "top-left",
] as const;

/** Where the zoom buttons cover no part of the diagram. */
function freeCorner(
  layout: SceneLayout,
  scale: number,
  width: number,
  height: number,
) {
  const dx = Math.max(0, (width - layout.width * scale) / 2);
  const dy = Math.max(0, (height - layout.height * scale) / 2);
  return (
    CORNERS.find((corner) => {
      const x = corner.endsWith("right") ? width - ZOOM_BOX.w : 0;
      const y = corner.startsWith("bottom") ? height - ZOOM_BOX.h : 0;
      return ![...layout.boxes.values()].some(
        (box) =>
          dx + box.x * scale < x + ZOOM_BOX.w &&
          dx + (box.x + box.w) * scale > x &&
          dy + box.y * scale < y + ZOOM_BOX.h &&
          dy + (box.y + box.h) * scale > y,
      );
    }) ?? CORNERS[0]
  );
}

const ZOOM_STEP = 1.25;
const NETWORK_TINTS = 5;

export function SceneDiagram({
  scene,
  stepKey,
  duration,
  selected,
  onSelect,
}: {
  scene: Scene;
  /** Changes with the step, so packets restart their journey. */
  stepKey: string;
  duration: number;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [viewport, { width, height }] = useSize();
  /**
   * Null is the readable size, which may scroll. "whole" shows everything,
   * however small that is.
   */
  const [zoom, setZoom] = useState<number | "whole" | null>(null);
  const readable = useMemo(
    () => fitScene(scene, width, height),
    [scene, width, height],
  );
  const readableFits =
    readable.layout.width * readable.scale <= width &&
    readable.layout.height * readable.scale <= height;
  const whole = useMemo(
    () => (zoom === "whole" ? fitWhole(scene, width, height) : null),
    [zoom, scene, width, height],
  );
  const { layout } = whole ?? readable;
  const scale = whole?.scale ?? (zoom as number | null) ?? readable.scale;
  const flows = useMemo(
    () =>
      scene.flows.map((flow) => ({
        ...flow,
        points: routeFlow(scene, layout, flow.path),
      })),
    [scene, layout],
  );
  const related = new Set(
    scene.edges.flatMap(({ from, to }) =>
      from === selected || to === selected ? [from, to] : [],
    ),
  );
  const tints = new Map(
    scene.nodes
      .filter(({ shape }) => shape === "bus")
      .map(({ id }, index) => [id, (index % NETWORK_TINTS) + 1]),
  );
  const focusId =
    scene.focus ??
    flows.at(-1)?.path.at(-1) ??
    scene.nodes.find(({ tone }) => tone === "active")?.id;

  // Bring the node that changed into view without moving the page.
  useEffect(() => {
    const box = focusId ? layout.boxes.get(focusId) : undefined;
    const view = viewport.current;
    if (!box || !view) return;
    const left = box.x * scale;
    const right = (box.x + box.w) * scale;
    const top = box.y * scale;
    const bottom = (box.y + box.h) * scale;
    if (left < view.scrollLeft || right > view.scrollLeft + view.clientWidth)
      view.scrollLeft = (left + right - view.clientWidth) / 2;
    if (top < view.scrollTop || bottom > view.scrollTop + view.clientHeight)
      view.scrollTop = (top + bottom - view.clientHeight) / 2;
  }, [focusId, stepKey, layout, viewport, scale]);

  // Zooming keeps the middle of the view in place.
  const drawnScale = useRef(scale);
  useLayoutEffect(() => {
    const view = viewport.current;
    const ratio = scale / drawnScale.current;
    drawnScale.current = scale;
    if (!view || ratio === 1) return;
    view.scrollLeft =
      (view.scrollLeft + view.clientWidth / 2) * ratio - view.clientWidth / 2;
    view.scrollTop =
      (view.scrollTop + view.clientHeight / 2) * ratio - view.clientHeight / 2;
  }, [scale, viewport]);

  const canZoomOut = scale > MIN_SCALE + 0.001;
  const canZoomIn = scale < MAX_SCALE - 0.001;
  const zoomTo = (next: number) =>
    setZoom(Math.min(MAX_SCALE, Math.max(MIN_SCALE, next)));

  const corner = freeCorner(layout, scale, width, height);

  return (
    <div className="scene-frame">
      <div className="scene-viewport" ref={viewport}>
        <div
          className="scene-sizer"
          style={{
            width: Math.floor(layout.width * scale),
            height: Math.floor(layout.height * scale),
          }}
        >
          <div
            className="scene-canvas"
            data-narrow={layout.narrow || undefined}
            data-selected={selected ? "" : undefined}
            style={{
              width: layout.width,
              height: layout.height,
              transform: scale === 1 ? undefined : `scale(${scale})`,
            }}
          >
            <svg
              className="scene-lines"
              width={layout.width}
              height={layout.height}
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="scene-arrow"
                  viewBox="0 0 8 8"
                  refX="7"
                  refY="4"
                  markerUnits="userSpaceOnUse"
                  markerWidth="11"
                  markerHeight="11"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0 8 4 0 8Z" fill="context-stroke" />
                </marker>
              </defs>
              {(scene.groups ?? []).map(({ id, tone }) => {
                const box = layout.groups.get(id);
                return (
                  box && (
                    <rect
                      key={id}
                      className="scene-group"
                      data-tone={tone ?? "neutral"}
                      x={box.x}
                      y={box.y}
                      width={box.w}
                      height={box.h}
                      rx={12}
                    />
                  )
                );
              })}
              {[...(layout.regions ?? [])].map(([id, boxes]) => (
                <g
                  key={id}
                  className="scene-region"
                  data-net={tints.get(id)}
                  data-related={related.has(id) || selected === id || undefined}
                >
                  {boxes.map((box, index) => (
                    <rect
                      key={index}
                      x={box.x}
                      y={box.y}
                      width={box.w}
                      height={box.h}
                      rx={12}
                    />
                  ))}
                </g>
              ))}
              {scene.edges.map((edge) => {
                const points = layout.edges.get(edge.id);
                // The tint of a network already shows who belongs to it.
                if (!points || tints.has(edge.to) || tints.has(edge.from))
                  return null;
                const on = edge.from === selected || edge.to === selected;
                return (
                  <path
                    key={edge.id}
                    className="scene-edge"
                    data-tone={edge.tone ?? "neutral"}
                    data-related={on || undefined}
                    strokeDasharray={edge.dashed ? "5 5" : undefined}
                    markerEnd={edge.arrow ? "url(#scene-arrow)" : undefined}
                    d={pathData(points)}
                  />
                );
              })}
              {flows.map((flow, index) => (
                <path
                  key={`${stepKey}-${index}`}
                  className="scene-trace"
                  data-outcome={flow.outcome}
                  markerEnd="url(#scene-arrow)"
                  d={pathData(flow.points)}
                />
              ))}
            </svg>
            {(scene.groups ?? []).map(({ id, title }) => {
              const box = layout.groups.get(id);
              return (
                box &&
                title && (
                  <span
                    className="scene-lane"
                    key={id}
                    style={{ left: box.x + 12, top: box.y + 5 }}
                  >
                    {title}
                  </span>
                )
              );
            })}
            {layout.laneLabels.map(({ text, x, y }) => (
              <span
                className="scene-lane"
                key={text}
                style={{ left: x, top: y - 12 }}
              >
                {text}
              </span>
            ))}
            {scene.edges.map((edge) => {
              const points = layout.edges.get(edge.id);
              if (!points || !edge.label) return null;
              // The message on its way takes the place of the label.
              const busy = scene.flows.some(({ path }) =>
                path.some(
                  (stop, step) =>
                    (stop === edge.from && path[step + 1] === edge.to) ||
                    (stop === edge.to && path[step + 1] === edge.from),
                ),
              );
              if (busy) return null;
              const at = points[Math.floor(points.length / 2)]!;
              // Long edges of a narrow bus run through a thin gutter on the left.
              const upright =
                layout.narrow &&
                scene.layout === "bus" &&
                at.x < Math.min(points[0]!.x, points.at(-1)!.x) - 8;
              // A short line has no room for its label. The text form has it.
              const half = textWidth(edge.label, 13) / 2 + 4;
              const covered =
                layout.narrow &&
                !upright &&
                [...layout.boxes.values()].some(
                  (box) =>
                    at.x + half > box.x &&
                    at.x - half < box.x + box.w &&
                    at.y + 8 > box.y &&
                    at.y - 8 < box.y + box.h,
                );
              if (covered) return null;
              return (
                <span
                  className="scene-edge-label"
                  key={edge.id}
                  data-tone={edge.tone ?? "neutral"}
                  data-upright={upright || undefined}
                  style={{ left: at.x, top: at.y }}
                  aria-hidden="true"
                >
                  {edge.label}
                </span>
              );
            })}
            {scene.nodes.map((node) => {
              const box = layout.boxes.get(node.id);
              if (!box) return null;
              const Icon = ICONS[node.icon];
              const inline = tagFits(node, box.w);
              const firstTag = inline ? node.tags?.[0] : undefined;
              const tags = (node.tags ?? []).slice(inline ? 1 : 0);
              const alarming = node.tone === "warn" || node.tone === "error";
              return (
                <button
                  type="button"
                  key={node.id}
                  className="scene-node"
                  data-tone={node.tone}
                  data-shape={node.shape ?? "card"}
                  data-net={tints.get(node.id)}
                  data-wrap={
                    (node.wrapStatus && width < NARROW_WIDTH) || undefined
                  }
                  data-compact={scene.layout === "tree" || undefined}
                  data-related={related.has(node.id) || undefined}
                  aria-pressed={selected === node.id}
                  aria-label={[
                    `${node.title}, ${node.status}`,
                    ...(node.tags ?? []),
                  ].join(", ")}
                  style={
                    {
                      "--node-x": `${box.x}px`,
                      transform: `translate(${box.x}px, ${box.y}px)`,
                      width: box.w,
                      height: box.h,
                    } as CSSProperties
                  }
                  onClick={() =>
                    onSelect(selected === node.id ? null : node.id)
                  }
                >
                  <span className="scene-node-title">
                    <Icon size={16} aria-hidden="true" />
                    <span title={node.title}>{node.title}</span>
                    {firstTag && <small>{firstTag}</small>}
                  </span>
                  <span className="scene-node-status">
                    {alarming && <TriangleAlert size={14} aria-hidden="true" />}
                    <span title={node.status}>{node.status}</span>
                  </span>
                  {tags.length > 0 && (
                    <span className="scene-node-tags">{tags.join(", ")}</span>
                  )}
                </button>
              );
            })}
            {flows.map((flow, index) =>
              flow.points.length ? (
                <span
                  className="scene-packet"
                  key={`${stepKey}-${index}`}
                  data-outcome={flow.outcome}
                  aria-hidden="true"
                  style={
                    {
                      offsetPath: `path("${pathData(flow.points)}")`,
                      "--flow-duration": `${duration}ms`,
                      "--half": `${Math.round(textWidth(flow.label, 13) / 2 + 14)}px`,
                    } as CSSProperties
                  }
                >
                  {flow.outcome === "blocked" && (
                    <X size={14} strokeWidth={3} />
                  )}
                  {flow.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
      <div
        className="scene-zoom"
        data-corner={corner}
        role="group"
        aria-label="Cỡ sơ đồ"
      >
        <button
          type="button"
          aria-label="Thu nhỏ"
          title="Thu nhỏ"
          aria-disabled={!canZoomOut}
          onClick={() => canZoomOut && zoomTo(scale / ZOOM_STEP)}
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Phóng to"
          title="Phóng to"
          aria-disabled={!canZoomIn}
          onClick={() => canZoomIn && zoomTo(scale * ZOOM_STEP)}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-pressed={zoom === "whole" || (zoom === null && readableFits)}
          title={
            zoom === "whole" && !readableFits
              ? "Về cỡ chữ dễ đọc"
              : "Hiện toàn bộ sơ đồ"
          }
          onClick={() =>
            setZoom(zoom === "whole" || readableFits ? null : "whole")
          }
        >
          <Maximize size={16} aria-hidden="true" /> Vừa khung
        </button>
      </div>
    </div>
  );
}
