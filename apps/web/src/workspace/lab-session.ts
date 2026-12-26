import type { SimulationEvent } from "@devvisual/simulation-core";
import type { LabState, RegisteredLab } from "../visualization/tool-module";
import type { CommandRun } from "./CommandTerminal";

const HISTORY_LIMIT = 20;
const DISPLAY_LIMIT = 160;

export type RecordedRun<State = LabState> = CommandRun<State> &
  Readonly<{ before: State; source: string }>;

export type Session = Readonly<{
  initialState: LabState;
  /** Configuration text behind the initial state, for labs that read one. */
  source?: string;
  runs: readonly RecordedRun[];
}>;

export type Frame = Readonly<{
  id: string;
  caption: string;
  detail: string;
  state: LabState;
  before: LabState;
  event?: SimulationEvent;
  /** The command this frame belongs to. The first frame has none. */
  command?: string;
  run?: Readonly<{ command: string; result: RecordedRun["result"] }>;
}>;

export function startSession(lab: RegisteredLab): Session {
  return { initialState: lab.initialState, runs: [] };
}

/** Rebuilds a session from its text and commands. Null when unreadable. */
export function openSession(
  lab: RegisteredLab,
  source: string,
  commands: readonly string[],
): Session | null {
  const initialState = lab.fromSource?.(source);
  if (!initialState) return null;
  let session: Session = { initialState, source, runs: [] };
  for (const command of commands) session = runCommand(lab, session, command);
  return session;
}

/** All commands since the start, or null when old ones were dropped. */
export function replayableCommands({ runs }: Session) {
  return runs.length && runs[0]!.number > 1
    ? null
    : runs.map(({ source }) => source);
}

export function latestState({ initialState, runs }: Session): LabState {
  return runs.at(-1)?.result.nextState ?? initialState;
}

export function runCommand(
  lab: RegisteredLab,
  session: Session,
  command: string,
): Session & Readonly<{ last: RecordedRun }> {
  const before = latestState(session);
  const number = (session.runs.at(-1)?.number ?? 0) + 1;
  const last: RecordedRun = {
    number,
    command:
      command.length > DISPLAY_LIMIT
        ? command.slice(0, DISPLAY_LIMIT) + "…"
        : command,
    source: command,
    before,
    result: lab.execute(before, command, number),
  };
  return {
    initialState: session.initialState,
    ...(session.source === undefined ? {} : { source: session.source }),
    runs: [...session.runs.slice(1 - HISTORY_LIMIT), last],
    last,
  };
}

/** One frame per event, and one for a command that changed nothing. */
export function framesOf(run: RecordedRun) {
  return Math.max(run.result.events.length, 1);
}

export function createFrames(
  lab: RegisteredLab,
  { initialState, runs }: Session,
): readonly Frame[] {
  const start = runs[0]?.before ?? initialState;
  const frames: Frame[] = [
    {
      id: "initial",
      state: start,
      before: start,
      caption:
        runs[0] && runs[0].number > 1
          ? "Đầu lịch sử lưu lại"
          : "Trạng thái đầu",
      detail: "Ảnh chụp trước lệnh đầu tiên trong dòng này",
    },
  ];
  for (const { number, source, result, before } of runs) {
    const run = { command: source, result };
    if (!result.events.length) {
      frames.push({
        id: String(number),
        state: result.nextState,
        before,
        command: source,
        run,
        caption: result.status === "failed" ? "Lệnh thất bại" : "Lệnh hoàn tất",
        detail: `Lệnh ${number} · Không có sự kiện thay đổi`,
      });
    }
    let state = before;
    for (const event of result.events) {
      const projected = lab.project(state, event);
      frames.push({
        id: event.id,
        state: projected.state,
        before: state,
        event,
        command: source,
        caption: projected.caption,
        detail: `Lệnh ${number} · Sự kiện ${event.sequence}`,
      });
      state = projected.state;
    }
  }
  return frames;
}
