import { ArrowLeft, ArrowRight, Copy } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { GuideDefinition, GuideTask } from "../learning/course-lessons";
import { courseLabel } from "../learning/course-catalog";
import { LearningShell } from "../ui/LearningShell";
import "./guided-workspace.css";

function ActiveTask({ step }: { step: GuideTask }) {
  const [copyFeedback, setCopyFeedback] = useState("");

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(step.command);
      setCopyFeedback("Đã chép lệnh.");
    } catch {
      setCopyFeedback("Bạn có thể chọn lệnh mẫu để sao chép thủ công.");
    }
  }

  return (
    <>
      <h3>{step.title}</h3>
      <p>{step.instruction}</p>
      <div className="guided-command">
        <code>{step.command}</code>
        <button type="button" onClick={() => void copyCommand()}>
          <Copy aria-hidden="true" size={16} /> Chép lệnh
        </button>
      </div>
      <p
        className={copyFeedback ? undefined : "lab-screen-reader"}
        role="status"
      >
        {copyFeedback}
      </p>
      <details className="guided-hint">
        <summary>Gợi ý</summary>
        <p>{step.hint}</p>
      </details>
    </>
  );
}

export type GuidedWorkspaceDetails = Readonly<{
  sequence?: ReactNode;
  context?: ReactNode;
  position?: string;
  reading?: ReactNode;
}>;

export function GuidedWorkspace({
  guide,
  relatedGuides,
  course,
  review,
  sequence,
  context,
  position,
  reading,
  completed,
  completion,
  session,
}: GuidedWorkspaceDetails & {
  guide: GuideDefinition;
  relatedGuides: readonly GuideDefinition[];
  course: keyof typeof courseLabel;
  review?: Readonly<{ path: string; label: string }>;
  completed: number;
  completion?: string;
  session: (display: {
    guidance: ReactNode;
    examples?: readonly string[];
  }) => ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const coursePath = `/courses/${course}`;
  const label = courseLabel[course];
  const guidePath = (item: GuideDefinition) =>
    `${coursePath}/lessons/${item.slug}`;
  const activeStep = guide.steps[completed];
  const lessonIndex = relatedGuides.findIndex(
    (item) => item.slug === guide.slug,
  );
  const previous = relatedGuides[lessonIndex - 1];
  const next = relatedGuides[lessonIndex + 1];

  useEffect(() => {
    const previous = document.title;
    document.title = `${guide.title} | DevVisual`;
    heading.current?.focus();
    return () => {
      document.title = previous;
    };
  }, [guide.title]);

  return (
    <LearningShell page="course">
      <header className="guided-intro" aria-labelledby="practice-title">
        <div className="guided-links">
          <Link className="guided-return" to={coursePath}>
            <ArrowLeft size={16} aria-hidden="true" /> Về lộ trình {label}
          </Link>
          {review && (
            <Link className="guided-return" to={review.path}>
              {review.label}
            </Link>
          )}
        </div>
        <h1 id="practice-title" ref={heading} tabIndex={-1}>
          {guide.title}
        </h1>
        {position && <p className="course-status">{position}</p>}
        <details className="guided-outline" key={guide.slug}>
          <summary>Danh sách bài thực hành</summary>
          <nav aria-label={`Các bài thực hành ${label}`}>
            <ul>
              {relatedGuides.map((item) => (
                <li key={item.slug}>
                  <Link
                    to={guidePath(item)}
                    aria-current={item.slug === guide.slug ? "page" : undefined}
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </details>
        {context && (
          <details className="guided-outline">
            <summary>Bối cảnh và giới hạn mô phỏng</summary>
            {context}
          </details>
        )}
      </header>
      <div className="guided-session">
        {session({
          examples: activeStep ? [activeStep.command] : undefined,
          guidance: (
            <>
              <section
                className="guided-panel"
                aria-labelledby="guided-objective"
              >
                <h2 id="guided-objective">Mục tiêu</h2>
                <p>{guide.objective}</p>
              </section>
              <section className="guided-panel" aria-labelledby="guided-task">
                <h2 id="guided-task">Nhiệm vụ</h2>
                <p role="status">
                  {activeStep
                    ? `Bước ${completed + 1}/${guide.steps.length}`
                    : "Đã xong các bước"}
                </p>
                {activeStep ? (
                  <ActiveTask key={activeStep.check} step={activeStep} />
                ) : (
                  <p>
                    {completion ??
                      "Chọn một sự kiện để xem lại kết quả, hoặc đặt lại phiên để luyện tập từ đầu."}
                  </p>
                )}
              </section>
              <p className="guided-boundary">
                Phiên này chạy trong trình duyệt với dữ liệu mẫu. Mỗi bài có
                trạng thái riêng.
              </p>
            </>
          ),
        })}
      </div>
      {reading && <div className="guided-reading">{reading}</div>}
      {sequence ? (
        <div className="guided-sequence">{sequence}</div>
      ) : (
        <nav
          className="reader-sequence guided-sequence"
          aria-label="Điều hướng thực hành"
        >
          {previous && (
            <Link className="reader-previous" to={guidePath(previous)}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>
                <small>Bài trước</small>
                {previous.title}
              </span>
            </Link>
          )}
          {next && (
            <Link to={guidePath(next)}>
              <span>
                <small>Bài tiếp theo</small>
                {next.title}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}
    </LearningShell>
  );
}
