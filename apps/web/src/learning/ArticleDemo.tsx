import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { SceneDiagram } from "../visualization/SceneDiagram";
import { describeScene } from "../visualization/scene-text";
import { registeredLabs } from "../visualization/tool-registry";
import "../visualization/visualization.css";
import {
  createFrames,
  runCommand,
  startSession,
  type Session,
} from "../workspace/lab-session";
import { usePlayback } from "../workspace/use-playback";
import type { ArticleDemo as Demo } from "./article-text";

/** The scene of a lab, played inside an article. */
export default function ArticleDemo({ demo }: { demo: Demo }) {
  const lab = registeredLabs.get(demo.lab)!;
  const [selected, setSelected] = useState<string | null>(null);
  const { frames, first } = useMemo(() => {
    const run = (session: Session, commands: readonly string[]) =>
      commands.reduce<Session>(
        (current, command) => runCommand(lab, current, command),
        session,
      );
    const ready = run(startSession(lab), demo.setup);
    return {
      first: createFrames(lab, ready).length - 1,
      frames: createFrames(lab, run(ready, demo.commands)),
    };
  }, [lab, demo]);
  const shown = useMemo(() => frames.slice(first), [frames, first]);
  const playback = usePlayback(shown.length, true);
  const frame = shown[playback.cursor]!;
  const scene = useMemo(() => lab.scene(frame), [lab, frame]);
  const node = scene.nodes.find(({ id }) => id === selected);
  const last = shown.length - 1;
  const started = playback.cursor > 0;
  // A command that only reads changes nothing on the map. Its answer is the point.
  const output =
    started && !frame.event && frame.run?.result.status === "succeeded"
      ? frame.run.result.stdout.trim()
      : "";

  return (
    <figure className="article-demo" aria-label={demo.caption}>
      <div className="article-map">
        <SceneDiagram
          scene={scene}
          stepKey={frame.id}
          duration={playback.duration}
          selected={node ? selected : null}
          onSelect={setSelected}
        />
      </div>
      <div className="article-dock console">
        <div className="demo-actions">
          <button
            type="button"
            className="console-primary"
            onClick={() => {
              setSelected(null);
              playback.toggle();
            }}
          >
            {playback.playing ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Play size={18} aria-hidden="true" />
            )}
            {playback.playing ? "Dừng" : "Chạy"}
          </button>
          <button
            type="button"
            aria-label="Bước trước"
            title="Bước trước"
            aria-disabled={playback.cursor === 0}
            onClick={() => playback.seek(Math.max(0, playback.cursor - 1))}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Bước sau"
            title="Bước sau"
            aria-disabled={playback.cursor === last}
            onClick={() => playback.seek(Math.min(last, playback.cursor + 1))}
          >
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <span>
            {playback.cursor}/{last}
          </span>
        </div>
        <div
          className="demo-story"
          role="group"
          aria-label="Diễn biến"
          tabIndex={0}
        >
          <code translate="no">
            {(started && frame.command) || demo.commands[0]}
          </code>
          {output && !node ? (
            <pre>{output}</pre>
          ) : (
            <p>
              {node
                ? node.explanation
                : started
                  ? scene.narration
                  : "Bấm Chạy để xem từng bước, hoặc bấm vào một thẻ để hỏi nó là gì."}
            </p>
          )}
          <p className="visually-hidden" role="status">
            {playback.playing || !started ? "" : output || scene.narration}
          </p>
        </div>
      </div>
      <figcaption>
        {demo.caption}
        <details>
          <summary>Mô tả sơ đồ bằng chữ</summary>
          <ul>
            {describeScene(scene).map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        </details>
      </figcaption>
    </figure>
  );
}
