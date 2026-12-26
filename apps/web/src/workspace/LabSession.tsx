import { PanelRightClose, PanelRightOpen, RotateCcw } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { SceneStage } from "../visualization/SceneStage";
import type { RegisteredLab } from "../visualization/tool-module";
import { CommandTerminal } from "./CommandTerminal";
import {
  createFrames,
  framesOf,
  openSession,
  replayableCommands,
  runCommand,
  type RecordedRun,
  type Session,
} from "./lab-session";
import { PlaybackTimeline } from "./PlaybackTimeline";
import { usePlayback } from "./use-playback";
import "./workspace.css";

export function LabSession({
  lab,
  session,
  onChange,
  aside,
  lesson,
  examples = lab.examples,
}: {
  lab: RegisteredLab;
  session: Session;
  /** Reports the new session and the command that produced it, if any. */
  onChange: (session: Session, run?: RecordedRun) => void;
  aside?: ReactNode;
  lesson?: ReactNode;
  examples?: readonly string[];
}) {
  const [resetCount, setResetCount] = useState(0);
  const [sideOpen, setSideOpen] = useState(true);
  const frameRef = useRef<HTMLDivElement>(null);
  const { runs } = session;
  const frames = useMemo(() => createFrames(lab, session), [lab, session]);
  const playback = usePlayback(frames.length);
  const frame = frames[playback.cursor]!;
  const scene = useMemo(() => lab.scene(frame), [lab, frame]);
  const latest = playback.cursor === playback.last;

  function execute(command: string) {
    const { last, ...next } = runCommand(lab, session, command);
    onChange(next, last);
    playback.follow(framesOf(last));
    return last.result;
  }

  function load(source: string, commands: readonly string[] = []) {
    const next = openSession(lab, source, commands);
    if (!next) return;
    onChange(next);
    setResetCount((count) => count + 1);
    playback.follow(next.runs.reduce((total, run) => total + framesOf(run), 0));
    // On a phone the file sits below the diagram that is about to move.
    const top = frameRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) frameRef.current?.scrollIntoView();
  }

  function reset() {
    if (!runs.length) return;
    if (!window.confirm("Đặt lại trạng thái và xóa lịch sử của bài này?"))
      return;
    onChange({ ...session, runs: [] });
    setResetCount((count) => count + 1);
    playback.follow(0);
  }

  const { Setup, StateView } = lab;
  const state = (
    <section className="lab-state" aria-labelledby="state-title">
      <header>
        <h2 id="state-title">Trạng thái</h2>
        {!latest && <span>Đang xem lại</span>}
      </header>
      <StateView state={frame.state} />
    </section>
  );
  const hasSide = Boolean(aside ?? Setup);
  return (
    <div
      className="lab"
      ref={frameRef}
      data-side={hasSide ? (sideOpen ? "open" : "closed") : undefined}
    >
      <SceneStage
        scene={scene}
        story={lab.story}
        moment={frame}
        stepKey={`${resetCount}-${frame.id}`}
        caption={frame.caption}
        detail={frame.detail}
        duration={playback.duration}
        onRun={execute}
      />
      <PlaybackTimeline
        frames={frames}
        playback={playback}
        announcement={
          playback.sought
            ? `Bước ${playback.cursor}. ${lab.summarize(frame.state)}. ${frame.caption}.`
            : ""
        }
      >
        <button
          type="button"
          aria-label="Đặt lại phiên"
          title="Đặt lại phiên"
          aria-disabled={!runs.length}
          onClick={reset}
        >
          <RotateCcw size={18} aria-hidden="true" />
        </button>
      </PlaybackTimeline>
      <CommandTerminal
        key={resetCount}
        runs={runs}
        examples={examples}
        execute={execute}
      />
      {hasSide && (
        <button
          type="button"
          className="lab-side-toggle"
          aria-expanded={sideOpen}
          onClick={() => setSideOpen(!sideOpen)}
        >
          {sideOpen ? (
            <PanelRightClose size={16} aria-hidden="true" />
          ) : (
            <PanelRightOpen size={16} aria-hidden="true" />
          )}
          {sideOpen ? "Ẩn khung bên" : "Mở khung bên"}
        </button>
      )}
      {hasSide && (
        <div className="lab-side" hidden={!sideOpen}>
          {aside ? (
            <div className="lab-guide">{aside}</div>
          ) : (
            Setup && (
              <Setup
                labId={lab.id}
                source={session.source}
                commands={replayableCommands(session)}
                load={load}
              />
            )
          )}
          {aside && state}
        </div>
      )}
      {!aside && state}
      {lesson && <div className="lab-below">{lesson}</div>}
    </div>
  );
}
