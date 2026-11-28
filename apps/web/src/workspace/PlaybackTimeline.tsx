import {
  ArrowLeft,
  ArrowRight,
  History,
  Pause,
  Play,
  SkipBack,
} from "lucide-react";
import { useEffect, useRef } from "react";

export type PlaybackFrame = Readonly<{
  id: string;
  value: number;
  caption: string;
  detail: string;
}>;

export function PlaybackTimeline({
  frames,
  cursor,
  playing,
  announcement,
  onSeek,
  onToggle,
}: {
  frames: readonly PlaybackFrame[];
  cursor: number;
  playing: boolean;
  announcement: string;
  onSeek: (index: number) => void;
  onToggle: () => void;
}) {
  const last = frames.length - 1;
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
    <section
      className="lab-panel lab-timeline"
      aria-labelledby="timeline-title"
    >
      <header className="lab-panel-header">
        <h2 id="timeline-title">
          <History size={18} aria-hidden="true" /> Dòng sự kiện
        </h2>
        <span className="lab-timeline-count">
          Bước {cursor} / {last}
        </span>
      </header>
      <div className="lab-playback">
        <button
          type="button"
          aria-disabled={cursor === 0}
          onClick={() => cursor > 0 && onSeek(0)}
        >
          <SkipBack size={16} aria-hidden="true" /> Về đầu
        </button>
        <button
          type="button"
          aria-disabled={cursor === 0}
          onClick={() => cursor > 0 && onSeek(cursor - 1)}
        >
          <ArrowLeft size={16} aria-hidden="true" /> Bước trước
        </button>
        <button
          type="button"
          className="lab-play"
          aria-disabled={last === 0}
          onClick={onToggle}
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
          aria-disabled={cursor === last}
          onClick={() => cursor < last && onSeek(cursor + 1)}
        >
          Bước sau <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="lab-screen-reader" role="status">
        {announcement}
      </p>
      <ol ref={list} className="lab-event-list" aria-label="Các bước đã ghi">
        {frames.map((frame, index) => (
          <li key={frame.id}>
            <button
              ref={index === cursor ? active : undefined}
              type="button"
              aria-current={index === cursor ? "step" : undefined}
              onClick={() => onSeek(index)}
            >
              <span className="lab-event-number" aria-hidden="true">
                {String(index).padStart(2, "0")}
              </span>
              <span>
                {frame.caption}
                <small>{frame.detail}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
