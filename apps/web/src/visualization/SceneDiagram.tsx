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
  Network,
  Package,
  Server,
  SquareTerminal,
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
import { layoutScene, pathData, routeFlow } from "./scene-layout";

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

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      if (element.clientWidth) setWidth(element.clientWidth);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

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
  const [viewport, width] = useWidth();
  const layout = useMemo(() => layoutScene(scene, width), [scene, width]);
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
  const focusId =
    scene.focus ??
    flows.at(-1)?.path.at(-1) ??
    scene.nodes.find(({ tone }) => tone === "active")?.id;

  // Bring the node that changed into view without moving the page.
  useEffect(() => {
    const box = focusId ? layout.boxes.get(focusId) : undefined;
    const view = viewport.current;
    if (!box || !view) return;
    if (box.x < view.scrollLeft || box.x + box.w > view.scrollLeft + width)
      view.scrollLeft = box.x + box.w / 2 - width / 2;
    if (
      box.y < view.scrollTop ||
      box.y + box.h > view.scrollTop + view.clientHeight
    )
      view.scrollTop = box.y + box.h / 2 - view.clientHeight / 2;
  }, [focusId, stepKey, layout, viewport, width]);

  return (
    <div className="scene-viewport" ref={viewport}>
      <div
        className="scene-canvas"
        data-narrow={layout.narrow || undefined}
        data-selected={selected ? "" : undefined}
        style={{ width: layout.width, height: layout.height }}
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
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0 0 8 4 0 8Z" fill="context-stroke" />
            </marker>
          </defs>
          {scene.edges.map((edge) => {
            const points = layout.edges.get(edge.id);
            if (!points) return null;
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
          const at = points[Math.floor(points.length / 2)]!;
          // Long edges of a narrow bus run through a thin gutter on the left.
          const upright =
            layout.narrow &&
            scene.layout === "bus" &&
            at.x < Math.min(points[0]!.x, points.at(-1)!.x) - 8;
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
          return (
            <button
              type="button"
              key={node.id}
              className="scene-node"
              data-tone={node.tone}
              data-shape={node.shape ?? "card"}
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
              onClick={() => onSelect(selected === node.id ? null : node.id)}
            >
              <span className="scene-node-title">
                <Icon size={16} aria-hidden="true" />
                <span>{node.title}</span>
              </span>
              <span className="scene-node-status">{node.status}</span>
              {node.tags && node.tags.length > 0 && (
                <span className="scene-node-tags">
                  {node.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </span>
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
                } as CSSProperties
              }
            >
              {flow.outcome === "blocked" && <X size={14} strokeWidth={3} />}
              {flow.label}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}
