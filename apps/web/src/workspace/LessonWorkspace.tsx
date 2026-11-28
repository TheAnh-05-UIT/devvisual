import {
  Activity,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Layers2,
  RotateCcw,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CommandTerminal, type CommandRun } from "./CommandTerminal";
import { PlaybackTimeline, type PlaybackFrame } from "./PlaybackTimeline";
import { readCounterStep, runCounterCommand } from "./counter-demo";
import "./workspace.css";

const LESSONS = [
  {
    id: "command-state",
    title: "Lệnh và trạng thái",
    description: "Quan sát cách một lệnh làm thay đổi giá trị của bộ đếm.",
    initialValue: 0,
    examples: ["add 2 3", "show"],
    steps: [
      "Chạy add 2 3 để cập nhật bộ đếm qua hai bước.",
      "Chọn một bước trong dòng sự kiện để xem giá trị tại thời điểm đó.",
      "Chạy show để đọc giá trị mới nhất.",
    ],
    takeaway:
      "Lệnh add tạo sự kiện cho mỗi lần cộng. Lệnh show đọc trạng thái và không tạo sự kiện thay đổi.",
  },
  {
    id: "event-playback",
    title: "Sự kiện và phát lại",
    description:
      "Lùi về một bước trước để hiểu trạng thái hiện tại hình thành như thế nào.",
    initialValue: 10,
    examples: ["add 1 2 3", "show"],
    steps: [
      "Chạy add 1 2 3 để tạo ba sự kiện có thứ tự.",
      "Chọn Về đầu rồi chọn Phát, hoặc tiến từng bước.",
      "Quay lại một bước cũ, rồi chạy show để so sánh với giá trị đang xem.",
    ],
    takeaway:
      "Phát lại chỉ thay đổi bước đang xem. Lệnh mới vẫn dùng giá trị mới nhất của phiên.",
  },
] as const;

type Lesson = (typeof LESSONS)[number];
type RecordedRun = CommandRun & Readonly<{ before: number }>;
const EMPTY_RUNS: readonly RecordedRun[] = [];
const HISTORY_LIMIT = 20;
const STEP_DURATION_MS = 550;

function createFrames(runs: readonly RecordedRun[], initialValue: number) {
  const frames: PlaybackFrame[] = [
    {
      id: "initial",
      value: runs[0]?.before ?? initialValue,
      caption:
        runs[0] && runs[0].number > 1
          ? "Đầu lịch sử lưu lại"
          : "Trạng thái đầu",
      detail: "Ảnh chụp trước lệnh đầu tiên trong dòng này",
    },
  ];
  for (const { number, result } of runs) {
    if (!result.events.length) {
      frames.push({
        id: String(number),
        value: result.nextState.value,
        caption:
          result.status === "failed" ? "Lệnh thất bại" : "Đọc trạng thái",
        detail: `Lệnh ${number} · Không có sự kiện thay đổi`,
      });
    }
    for (const event of result.events) {
      const step = readCounterStep(event);
      if (step) {
        frames.push({
          id: event.id,
          value: step.value,
          caption: `Cộng ${step.amount}`,
          detail: `Lệnh ${number} · Sự kiện ${event.sequence}`,
        });
      }
    }
  }
  return frames;
}

function WorkspaceSession({
  lesson,
  runs,
  onRunsChange,
}: {
  lesson: Lesson;
  runs: readonly RecordedRun[];
  onRunsChange: (runs: readonly RecordedRun[]) => void;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const frames = createFrames(runs, lesson.initialValue);
  const lastIndex = frames.length - 1;
  const frameIndex = cursor ?? lastIndex;
  const frame = frames[frameIndex]!;

  useEffect(() => {
    if (!playing || frameIndex >= lastIndex) return;
    const timer = window.setTimeout(() => {
      const next = frameIndex + 1;
      setCursor(next);
      if (next === lastIndex) setPlaying(false);
    }, STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [playing, frameIndex, lastIndex]);

  function execute(command: string): CommandRun["result"] {
    const previous = runs.at(-1);
    const number = (previous?.number ?? 0) + 1;
    const before = previous?.result.nextState.value ?? lesson.initialValue;
    const result = runCounterCommand(before, command, number);
    const displayCommand =
      command.length > 160 ? command.slice(0, 160) + "…" : command;
    onRunsChange([
      ...runs.slice(1 - HISTORY_LIMIT),
      { number, command: displayCommand, before, result },
    ]);
    setPlaying(false);
    setCursor(null);
    return result;
  }

  function seek(index: number) {
    setPlaying(false);
    setCursor(index);
  }

  function togglePlayback() {
    if (lastIndex === 0) return;
    if (playing) {
      setPlaying(false);
    } else {
      if (frameIndex === lastIndex) setCursor(0);
      setPlaying(true);
    }
  }

  function resetSession() {
    if (!window.confirm("Đặt lại bộ đếm và xóa lịch sử của bài này?")) return;
    onRunsChange(EMPTY_RUNS);
    setPlaying(false);
    setCursor(null);
    setResetCount((count) => count + 1);
  }

  return (
    <>
      <div className="lab-workspace-grid">
        <CommandTerminal
          key={resetCount}
          runs={runs}
          examples={lesson.examples}
          execute={execute}
        />
        <section className="lab-panel lab-state" aria-labelledby="state-title">
          <header className="lab-panel-header">
            <h2 id="state-title">
              <Activity size={18} aria-hidden="true" /> Trạng thái
            </h2>
            <span className="lab-state-mode">
              {frameIndex === lastIndex ? "Mới nhất" : "Đang xem lại"}
            </span>
          </header>
          <div className="lab-state-view">
            <p>Giá trị bộ đếm</p>
            <strong>{frame.value}</strong>
            <meter
              min={0}
              max={99}
              value={frame.value}
              aria-label="Giá trị trên thang 0 đến 99"
            />
            <div className="lab-state-scale" aria-hidden="true">
              <span>0 · Tối thiểu</span>
              <span>99 · Tối đa</span>
            </div>
          </div>
          <div className="lab-state-caption">
            <span>{frame.caption}</span>
            <small>{frame.detail}</small>
          </div>
        </section>
        <PlaybackTimeline
          frames={frames}
          cursor={frameIndex}
          playing={playing}
          announcement={
            cursor !== null && !playing
              ? `Bước ${frameIndex}. Giá trị ${frame.value}. ${frame.caption}.`
              : ""
          }
          onSeek={seek}
          onToggle={togglePlayback}
        />
      </div>
      <aside className="lab-guide" aria-labelledby="guide-title">
        <section className="lab-panel">
          <header className="lab-panel-header">
            <h2 id="guide-title">
              <BookOpen size={18} aria-hidden="true" /> Hướng dẫn
            </h2>
          </header>
          <ol className="lab-lesson-steps">
            {lesson.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="lab-takeaway">
            <h3>
              <CircleHelp size={16} aria-hidden="true" /> Điều cần nhớ
            </h3>
            <p>{lesson.takeaway}</p>
          </div>
        </section>
        <button
          type="button"
          className="lab-reset"
          aria-disabled={!runs.length}
          onClick={() => runs.length && resetSession()}
        >
          <RotateCcw size={16} aria-hidden="true" /> Đặt lại phiên
        </button>
      </aside>
    </>
  );
}

export function LessonWorkspace() {
  const { lessonId } = useParams();
  const [lessonRuns, setLessonRuns] = useState<
    Partial<Record<Lesson["id"], readonly RecordedRun[]>>
  >({});
  const lesson =
    LESSONS.find(({ id }) => id === lessonId) ?? (lessonId ? null : LESSONS[0]);
  const heading = useRef<HTMLHeadingElement>(null);
  const priorLesson = useRef(lesson?.id);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${lesson?.title ?? "Không tìm thấy bài học"} | DevVisual`;
    if (priorLesson.current !== lesson?.id) heading.current?.focus();
    priorLesson.current = lesson?.id;
    return () => {
      document.title = previousTitle;
    };
  }, [lesson]);

  return (
    <div className="learning-workspace">
      <a className="skip-link" href="#main-content">
        Chuyển đến nội dung chính
      </a>
      <header className="lab-topbar">
        <Link className="wordmark" to="/" aria-label="DevVisual, trang chủ">
          <span className="wordmark-icon" aria-hidden="true">
            D<span>.</span>
          </span>
          <span>
            dev<span className="wordmark-light">visual</span>
          </span>
        </Link>
        <span className="lab-topbar-title">
          <ChevronRight size={14} aria-hidden="true" /> Phòng thực hành
        </span>
        <a className="lab-back" href="/#lo-trinh">
          <ArrowLeft size={16} aria-hidden="true" /> Về lộ trình
        </a>
      </header>
      <div className="lab-layout">
        <nav className="lab-lessons" aria-label="Danh sách bài học">
          <p>
            <Layers2 size={16} aria-hidden="true" /> Bài học
          </p>
          <ul>
            {LESSONS.map(({ id, title }, index) => (
              <li key={id}>
                <Link
                  to={`/workspace/${id}`}
                  aria-current={lesson?.id === id ? "page" : undefined}
                >
                  <span aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main-content" className="lab-main" tabIndex={-1}>
          <header className="lab-intro">
            {lesson && <p className="lab-topic">Thực hành bộ đếm</p>}
            <h1 ref={heading} tabIndex={-1}>
              {lesson?.title ?? "Không tìm thấy bài học"}
            </h1>
            <p>
              {lesson?.description ??
                "Chọn một bài trong danh sách để bắt đầu thực hành."}
            </p>
          </header>
          {lesson && (
            <WorkspaceSession
              key={lesson.id}
              lesson={lesson}
              runs={lessonRuns[lesson.id] ?? EMPTY_RUNS}
              onRunsChange={(runs) =>
                setLessonRuns((history) => ({ ...history, [lesson.id]: runs }))
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
