import type { LabState, Moment, RegisteredLab } from "./tool-module";
import type { ShownLine, StoryBeat, StoryScene } from "./story";

export type StoryFrame = Readonly<{
  moment: Moment<LabState>;
  say: string;
  /** Command on show, already in its real form. Empty when there is none. */
  command: string;
  /** Where people write that line. */
  source: string;
  pace: number;
  /** Beat that this frame belongs to. The opening of a scene has -1. */
  beat: number;
  /** The last frame of a beat waits for the reader. */
  rests: boolean;
  /** Types of the events that this frame passed. */
  passed: readonly string[];
}>;

export type PlayedScene = Readonly<{
  scene: StoryScene;
  frames: readonly StoryFrame[];
}>;

type Pending = Readonly<{ command: string; moment: Moment<LabState> }>;

const DEFAULT_PACE = 1100;

const show = (line: ShownLine) =>
  typeof line === "string"
    ? { source: "Lệnh thật", command: line }
    : { source: line.source, command: line.text };

/** Runs every scene through the simulator. The result never changes. */
export function playStory(lab: RegisteredLab): readonly PlayedScene[] {
  const { story } = lab;
  if (!story) return [];
  const real = (command: string) => story.real?.[command] ?? command;
  let end = lab.initialState;
  let shownState = lab.initialState;
  let queue: Pending[] = [];
  let number = 0;

  function run(command: string) {
    number += 1;
    const before = end;
    const result = lab.execute(before, command, number);
    end = result.nextState;
    if (!result.events.length)
      queue.push({
        command,
        moment: { state: end, before, run: { command, result } },
      });
    let state = before;
    for (const event of result.events) {
      const next = lab.project(state, event).state;
      queue.push({ command, moment: { state: next, before: state, event } });
      state = next;
    }
  }

  function playBeat(
    beat: StoryBeat,
    index: number,
    scene: StoryScene,
  ): StoryFrame[] {
    beat.run?.forEach(run);
    return beat.steps.map(({ to, say, pace = DEFAULT_PACE }, position) => {
      let count = queue.length;
      if (to) {
        const [type, nth = "1"] = to.split("#");
        let left = Number(nth);
        count =
          queue.findIndex(
            ({ moment }) => moment.event?.type === type && (left -= 1) === 0,
          ) + 1;
        if (!count)
          throw new Error(
            `${lab.id}, "${scene.name}": no event ${to} in this beat`,
          );
      }
      const passed = queue.slice(0, count);
      queue = queue.slice(count);
      const last = passed.at(-1);
      const before = shownState;
      shownState = last?.moment.state ?? shownState;
      return {
        moment: {
          state: shownState,
          before,
          ...(last?.moment.event ? { event: last.moment.event } : {}),
          ...(last?.moment.run ? { run: last.moment.run } : {}),
        },
        say,
        ...show(real(last?.command ?? beat.run?.at(-1) ?? "")),
        pace,
        beat: index,
        rests: position === beat.steps.length - 1,
        passed: passed.flatMap(({ moment }) => moment.event?.type ?? []),
      };
    });
  }

  return story.scenes.map((scene) => {
    if (scene.setup) {
      end = lab.initialState;
      queue = [];
      scene.setup.forEach(run);
      queue = [];
      shownState = end;
    }
    const opening: StoryFrame = {
      moment: { state: shownState, before: shownState },
      say: scene.say,
      ...show(scene.shown ?? ""),
      pace: DEFAULT_PACE,
      beat: -1,
      rests: true,
      passed: [],
    };
    return {
      scene,
      frames: [
        opening,
        ...scene.beats.flatMap((beat, index) => playBeat(beat, index, scene)),
      ],
    };
  });
}

/** Time to follow the movement and read the sentence. */
export const holdOf = ({ pace, say }: StoryFrame) =>
  Math.max(pace + 500, Math.min(4200, 900 + say.length * 32));
