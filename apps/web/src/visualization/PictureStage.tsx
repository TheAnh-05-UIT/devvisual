import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { DrawnContext, StageContext } from "./picture-stage-context";
import type { Scene } from "./scene";
import type { LabState, Moment } from "./tool-module";
import type { Story } from "./story";
import "./picture.css";

/** Below this width the wide drawing would shrink its text under 14px. */
const WIDE_FROM = 1000;

/** The effects of the children run first, so their first places are settled
 * before anything may travel. */
function Drawing({ children }: { children: ReactNode }) {
  const drawn = useRef(false);
  useLayoutEffect(() => {
    drawn.current = true;
  }, []);
  return <DrawnContext value={drawn}>{children}</DrawnContext>;
}

/** The drawing of a lab on its coloured ground. */
export function PictureStage({
  story,
  moment,
  pace,
  label,
  scene,
  selected = null,
  onSelect,
  children,
}: {
  story: Story<LabState>;
  moment: Moment<LabState>;
  pace: number;
  /** Text equivalent. The parts speak for themselves when they are buttons. */
  label: string;
  scene?: Scene;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  children?: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const { wide, tall } = story.size;
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const measure = () => {
      const { offsetWidth: width } = element;
      if (width) setNarrow(width < WIDE_FROM);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const stage = useMemo(
    () => ({
      pace,
      ...(scene && onSelect
        ? {
            nodes: new Map(scene.nodes.map((node) => [node.id, node])),
            selected,
            onSelect,
          }
        : {}),
    }),
    [pace, scene, selected, onSelect],
  );
  const [width, height] = narrow ? tall : wide;
  return (
    <div
      ref={frame}
      className="pic-stage"
      data-hue={story.hue}
      data-narrow={narrow || undefined}
      style={{ "--pic-w": width, "--pic-h": height } as CSSProperties}
      onClick={() => onSelect?.(null)}
    >
      <StageContext value={stage}>
        <svg
          className="pic"
          viewBox={`0 0 ${width} ${height}`}
          role={onSelect ? "group" : "img"}
          aria-label={label}
          // Both drawings share ids, so a change of shape starts afresh.
          key={narrow ? "tall" : "wide"}
        >
          <Drawing>
            <story.Picture moment={moment} narrow={narrow} />
          </Drawing>
        </svg>
      </StageContext>
      {children}
    </div>
  );
}

/** One still moment of a story, cut to its telling part, for lists. */
export function StoryCover({
  story,
  moment,
}: {
  story: Story<LabState>;
  moment: Moment<LabState>;
}) {
  return (
    <span className="pic-cover" data-hue={story.hue} aria-hidden="true">
      <svg
        className="pic"
        viewBox={story.cover.crop.join(" ")}
        preserveAspectRatio="xMidYMid slice"
      >
        <story.Picture moment={moment} narrow={false} />
      </svg>
    </span>
  );
}
