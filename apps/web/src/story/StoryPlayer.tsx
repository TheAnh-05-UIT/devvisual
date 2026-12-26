import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PictureStage } from "../visualization/PictureStage";
import { describeScene } from "../visualization/scene-text";
import { holdOf, playStory } from "../visualization/story-frames";
import type { RegisteredLab } from "../visualization/tool-module";
import { prefersReducedMotion } from "../workspace/use-playback";
import "./story.css";

/** Plays the story of a lab: one picture, one sentence, one main button. */
export function StoryPlayer({
  lab,
  only,
  start,
  label,
  onPractice,
  children,
}: {
  lab: RegisteredLab;
  /** Indexes of the scenes to show. All of them by default. */
  only?: readonly number[];
  /** Label of the very first button. */
  start?: string;
  /** Name of the region. The question of the lab by default. */
  label?: string;
  onPractice?: () => void;
  children?: ReactNode;
}) {
  const story = lab.story!;
  const scenes = useMemo(() => {
    const all = playStory(lab);
    return only ? only.map((index) => all[index]!) : all;
  }, [lab, only]);
  const [place, setPlace] = useState({ scene: 0, frame: 0 });
  const [answer, setAnswer] = useState<number | null>(null);
  const [still] = useState(prefersReducedMotion);
  const button = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);

  const { scene, frames } = scenes[place.scene]!;
  const frame = frames[place.frame]!;
  const moving = !frame.rests;
  const beat = scene.beats[frame.beat];
  const nextBeat = moving ? undefined : scene.beats[frame.beat + 1];
  const nextScene = scenes[place.scene + 1]?.scene;

  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(
      () => setPlace((now) => ({ ...now, frame: now.frame + 1 })),
      holdOf(frame),
    );
    return () => window.clearTimeout(timer);
  }, [moving, frame]);

  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    button.current?.focus({ preventScroll: true });
  }, [place]);

  const forward = () => setPlace((now) => ({ ...now, frame: now.frame + 1 }));
  function open(index: number) {
    setAnswer(null);
    setPlace({ scene: index, frame: 0 });
  }
  function choose(index: number) {
    refocus.current = true;
    setAnswer(index);
    forward();
  }
  function finishBeat() {
    const end = frames.findIndex(
      ({ rests }, index) => rests && index >= place.frame,
    );
    setPlace({ ...place, frame: end });
  }

  const verdict =
    beat?.ask !== undefined && !moving && answer !== null
      ? answer === beat.correct
        ? "Đúng rồi. "
        : "Chưa phải. "
      : "";
  const asks = nextBeat?.ask !== undefined ? nextBeat : undefined;
  const first = place.scene === 0 && place.frame === 0;
  const main = moving
    ? { label: "Tới luôn", act: finishBeat }
    : nextBeat?.button
      ? {
          label: first && start ? start : nextBeat.button,
          act: () => {
            setAnswer(null);
            forward();
          },
        }
      : nextScene
        ? {
            label: scene.next ?? `Tiếp: ${nextScene.name.toLowerCase()}`,
            act: () => open(place.scene + 1),
          }
        : onPractice
          ? { label: "Tự thử bằng lệnh", act: onPractice }
          : { label: "Xem lại từ đầu", act: () => open(0) };
  const ended = !moving && !nextBeat && !nextScene;

  return (
    <section className="story" aria-label={label ?? story.question}>
      <PictureStage
        story={story}
        moment={frame.moment}
        pace={still ? 0 : frame.pace}
        label={`Hình minh họa. ${frame.say}`}
      />
      <div className="story-panel">
        <div className="story-row">
          <div className="story-say" aria-live="polite">
            <p>
              {verdict}
              {frame.say}
            </p>
            {asks && <p className="story-ask">{asks.ask}</p>}
          </div>
          <div className="story-act" data-options={asks ? "" : undefined}>
            {asks ? (
              asks.options.map((option, index) => (
                <button
                  type="button"
                  key={option}
                  onClick={() => choose(index)}
                >
                  {option}
                </button>
              ))
            ) : (
              <>
                {ended && onPractice && (
                  <button type="button" onClick={() => open(0)}>
                    Xem lại từ đầu
                  </button>
                )}
                <button
                  type="button"
                  ref={button}
                  className={moving ? undefined : "story-go"}
                  data-next={!moving && !nextBeat ? "" : undefined}
                  onClick={main.act}
                >
                  {main.label}
                </button>
              </>
            )}
          </div>
        </div>
        <div className="story-row story-places">
          <nav className="story-scenes" aria-label="Các cảnh">
            {scenes.length > 1 &&
              scenes.map(({ scene: { name } }, index) => (
                <button
                  type="button"
                  key={name}
                  aria-current={index === place.scene ? "step" : undefined}
                  onClick={() => open(index)}
                >
                  {name}
                </button>
              ))}
          </nav>
          <p className="story-command">
            {frame.command && (
              <>
                {frame.source}: <code translate="no">{frame.command}</code>
              </>
            )}
          </p>
        </div>
      </div>
      {children}
      <details className="story-text">
        <summary>Mô tả hình bằng chữ</summary>
        <ul>
          {describeScene(lab.scene(frame.moment)).map((text, index) => (
            <li key={index}>{text}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
