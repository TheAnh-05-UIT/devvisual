import { Pause, Play, Power, RotateCcw } from "lucide-react";
import { useLayoutEffect, useMemo, useState } from "react";
import { COMPOSE_SAMPLES } from "../tools/compose/compose-samples";
import { isUp, type ComposeState } from "../tools/compose/compose-state";
import { SceneDiagram } from "../visualization/SceneDiagram";
import { registeredLabs } from "../visualization/tool-registry";
import "../visualization/visualization.css";
import {
  createFrames,
  framesOf,
  latestState,
  openSession,
  runCommand,
} from "../workspace/lab-session";
import { usePlayback } from "../workspace/use-playback";

const lab = registeredLabs.get("docker-compose")!;
const start = () =>
  openSession(lab, COMPOSE_SAMPLES[0]!.source, ["docker compose up -d"])!;

/** The real Compose lab, reduced to one question: what breaks without db? */
export default function HomeDemo() {
  const [session, setSession] = useState(start);
  const [selected, setSelected] = useState<string | null>(null);
  const frames = useMemo(() => createFrames(lab, session), [session]);
  const playback = usePlayback(frames.length);
  const frame = frames[playback.cursor]!;
  const scene = useMemo(() => lab.scene(frame), [frame]);
  const node = scene.nodes.find(({ id }) => id === selected);
  const dbRuns = isUp(latestState(session) as unknown as ComposeState, "db");
  const command = session.runs.at(-1)!.command;

  // Plays the start once when the page opens.
  const { follow } = playback;
  useLayoutEffect(() => {
    follow(createFrames(lab, start()).length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function switchDb() {
    const { last, ...next } = runCommand(
      lab,
      session,
      dbRuns ? "docker compose stop db" : "docker compose up -d db",
    );
    setSelected(null);
    setSession(next);
    playback.follow(framesOf(last));
  }

  function restart() {
    const next = start();
    setSelected(null);
    setSession(next);
    playback.follow(createFrames(lab, next).length - 1);
  }

  return (
    <>
      <SceneDiagram
        scene={scene}
        stepKey={frame.id}
        duration={playback.duration}
        selected={node ? selected : null}
        onSelect={setSelected}
      />
      <div className="demo-dock console">
        <div className="demo-actions">
          <button type="button" className="console-primary" onClick={switchDb}>
            <Power size={18} aria-hidden="true" />
            {dbRuns ? "Tắt db" : "Bật lại db"}
          </button>
          <button
            type="button"
            aria-label={playback.playing ? "Tạm dừng" : "Phát"}
            title={playback.playing ? "Tạm dừng" : "Phát"}
            onClick={playback.toggle}
          >
            {playback.playing ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Play size={18} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-label="Chạy lại từ đầu"
            title="Chạy lại từ đầu"
            onClick={restart}
          >
            <RotateCcw size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="demo-story">
          <code translate="no">{command}</code>
          <p>{node ? node.explanation : scene.narration}</p>
          <p className="visually-hidden" role="status">
            {playback.playing ? "" : scene.narration}
          </p>
        </div>
        <a href="/workspace/docker-compose">Dán file Compose của bạn</a>
      </div>
    </>
  );
}
