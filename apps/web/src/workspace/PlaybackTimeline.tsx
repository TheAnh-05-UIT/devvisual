import { ArrowLeft, ArrowRight, Pause, Play, SkipBack } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { SPEEDS, type usePlayback } from "./use-playback";

export type PlaybackFrame = Readonly<{
  id: string;
  caption: string;
  detail: string;
}>;

export function PlaybackTimeline({
  frames,
  playback,
  announcement,
  children,
}: {
  frames: readonly PlaybackFrame[];
  playback: ReturnType<typeof usePlayback>;
  announcement: string;
  /** Extra controls at the end of the strip. */
  children?: ReactNode;
}) {
  const { cursor, last, playing, speed, seek, toggle, setSpeed } = playback;
  const activeId = frames[cursor]?.id;
  const list = useRef<HTMLOListElement>(null);
  const active = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const viewport = list.current;
    const button = active.current;
    if (!viewport || !button) return;
    const visible = viewport.getBoundingClientRect();
    const selected = button.getBoundingClientRect();
    if (selected.top < visible.top + 4) {
      viewport.scrollTop += selected.top - visible.top - 4;
    } else if (selected.bottom > visible.bottom - 4) {
      viewport.scrollTop += selected.bottom - visible.bottom + 4;
    }
  }, [activeId]);

  return (
    <section className="lab-timeline" aria-labelledby="timeline-title">
      <div className="lab-transport console">
        <button
          type="button"
          aria-label="Về đầu"
          title="Về đầu"
          aria-disabled={cursor === 0}
          onClick={() => cursor > 0 && seek(0)}
        >
          <SkipBack size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Bước trước"
          title="Bước trước"
          aria-disabled={cursor === 0}
          onClick={() => cursor > 0 && seek(cursor - 1)}
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="console-primary"
          aria-disabled={last === 0}
          onClick={toggle}
        >
          {playing ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
          {playing ? "Tạm dừng" : "Phát"}
        </button>
        <button
          type="button"
          aria-label="Bước sau"
          title="Bước sau"
          aria-disabled={cursor === last}
          onClick={() => cursor < last && seek(cursor + 1)}
        >
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        <input
          className="lab-scrubber"
          type="range"
          min={0}
          max={Math.max(last, 1)}
          value={cursor}
          disabled={last === 0}
          aria-label="Kéo đến thời điểm"
          aria-valuetext={`Bước ${cursor} trên ${last}: ${frames[cursor]?.caption}`}
          onChange={(event) => seek(Number(event.target.value))}
        />
        <span className="lab-count">
          Bước {cursor} / {last}
        </span>
        <label className="lab-speed">
          <span className="visually-hidden">Tốc độ</span>
          <select
            value={speed}
            title="Tốc độ"
            onChange={(event) => setSpeed(Number(event.target.value))}
          >
            {SPEEDS.map((value) => (
              <option key={value} value={value}>
                {String(value).replace(".", ",")}×
              </option>
            ))}
          </select>
        </label>
        {children}
      </div>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      <div className="lab-events">
        <h2 id="timeline-title">Dòng sự kiện</h2>
        <ol ref={list} className="lab-event-list" aria-label="Các bước đã ghi">
          {frames.map((frame, index) => (
            <li key={frame.id}>
              <button
                ref={index === cursor ? active : undefined}
                type="button"
                aria-current={index === cursor ? "step" : undefined}
                onClick={() => seek(index)}
              >
                <span className="lab-event-number" aria-hidden="true">
                  {index}
                </span>
                <span>
                  {frame.caption}
                  <small>{frame.detail}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
