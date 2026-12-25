import { Activity, RotateCcw } from "lucide-react";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { SceneStage } from "../visualization/SceneStage";
import type { LabState, RegisteredLab } from "../visualization/tool-module";
import { CommandTerminal } from "./CommandTerminal";
import {
  createFrames,
  framesOf,
  runCommand,
  startSession,
  type RecordedRun,
  type Session,
} from "./lab-session";
import { PlaybackTimeline } from "./PlaybackTimeline";
import { usePlayback } from "./use-playback";
import "./workspace.css";

const WIDE = "(min-width: 900px)";
const watchWide = (listener: () => void) => {
  const media = window.matchMedia?.(WIDE);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
};
const isWide = () => window.matchMedia?.(WIDE).matches ?? false;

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
  // Beside a tall side column, the lesson fills the space under the diagram.
  const wide = useSyncExternalStore(watchWide, isWide);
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

  function load(initialState: LabState, commands: readonly string[] = []) {
    let next: Session = { initialState, runs: [] };
    let added = 0;
    for (const command of commands) {
      const { last, ...after } = runCommand(lab, next, command);
      next = after;
      added += framesOf(last);
    }
    onChange(next);
    setResetCount((count) => count + 1);
    playback.follow(added);
  }

  function reset() {
    if (!runs.length) return;
    if (!window.confirm("Đặt lại trạng thái và xóa lịch sử của bài này?"))
      return;
    onChange({ ...startSession(lab), initialState: session.initialState });
    setResetCount((count) => count + 1);
    playback.follow(0);
  }

  const { Setup, StateView } = lab;
  return (
    <div
      className="lab-workspace-grid"
      data-aside={aside ? "guide" : Setup ? "setup" : undefined}
    >
      {(aside || Setup) && (
        <div className="lab-aside">
          {aside}
          {Setup && (
            <Setup
              state={session.initialState}
              commands={runs.map(({ source }) => source)}
              load={load}
            />
          )}
        </div>
      )}
      <div className="lab-center">
        <SceneStage
          scene={scene}
          stepKey={`${resetCount}-${frame.id}`}
          caption={frame.caption}
          detail={frame.detail}
          latest={latest}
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
        />
        {wide && lesson}
      </div>
      <div className="lab-side">
        <CommandTerminal
          key={resetCount}
          runs={runs}
          examples={examples}
          execute={execute}
        />
        <section className="lab-panel lab-state" aria-labelledby="state-title">
          <header className="lab-panel-header">
            <h2 id="state-title">
              <Activity size={18} aria-hidden="true" /> Trạng thái
            </h2>
            <span className="lab-state-mode">
              {latest ? "Mới nhất" : "Đang xem lại"}
            </span>
          </header>
          <StateView state={frame.state} />
        </section>
        <button
          type="button"
          className="lab-reset"
          aria-disabled={!runs.length}
          onClick={reset}
        >
          <RotateCcw size={16} aria-hidden="true" /> Đặt lại phiên
        </button>
      </div>
      {!wide && lesson}
    </div>
  );
}
