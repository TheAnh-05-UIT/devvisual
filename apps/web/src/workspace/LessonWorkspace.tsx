import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { articleForLab } from "../learning/article-catalog";
import { StoryPlayer } from "../story/StoryPlayer";
import { LearningShell } from "../ui/LearningShell";
import { labGroups, registeredLabs } from "../visualization/tool-registry";
import { startSession, type Session } from "./lab-session";
import { LabLessonPanel } from "./LabLessonPanel";
import { LabSession } from "./LabSession";

export function LessonWorkspace() {
  const { lessonId } = useParams();
  const [sessions, setSessions] = useState<Partial<Record<string, Session>>>(
    {},
  );
  const lab = lessonId ? registeredLabs.get(lessonId) : undefined;
  const [search, setSearch] = useSearchParams();
  const practice = !lab?.story || search.get("mode") === "practice";
  const title =
    lab?.story?.question ??
    lab?.title ??
    (lessonId ? "Không tìm thấy bài học" : "Phòng thực hành");
  const heading = useRef<HTMLHeadingElement>(null);
  const priorTitle = useRef(title);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${title} | DevVisual`;
    if (priorTitle.current !== title) heading.current?.focus();
    priorTitle.current = title;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  function showPractice(on: boolean) {
    setSearch(on ? { mode: "practice" } : {}, { replace: true });
    window.scrollTo({ top: 0 });
  }

  const article = lab && articleForLab(lab.id);

  if (!lab)
    return (
      <LearningShell page="workspace">
        <div className="picker">
          <h1 ref={heading} tabIndex={-1}>
            {title}
          </h1>
          <p>
            {lessonId
              ? "Link này không trỏ tới bài nào. Hãy chọn một bài bên dưới."
              : "Chọn một bài. Kết quả của mỗi bài được giữ lại cho tới khi bạn tải lại trang."}
          </p>
          <nav aria-label="Danh sách bài học">
            {[...labGroups].map(([group, items]) => (
              <section key={group} aria-label={group}>
                <h2>{group}</h2>
                <ul>
                  {items.map(({ id, title, description }) => (
                    <li key={id}>
                      <Link to={`/workspace/${id}`}>{title}</Link>
                      <p>{description}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
        </div>
      </LearningShell>
    );

  return (
    <LearningShell page="workspace">
      <header className="lab-head" data-practice={practice || undefined}>
        <Link to="/workspace" aria-label="Các bài" title="Các bài">
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {practice && (
          <nav aria-label="Trong trang này">
            <a href="#timeline-title">Sự kiện</a>
            <a href="#state-title">Trạng thái</a>
            <a href="#guide-title">Bài học</a>
          </nav>
        )}
        {lab.story && (
          <div className="mode-switch" role="group" aria-label="Cách học">
            <button
              type="button"
              aria-pressed={!practice}
              onClick={() => showPractice(false)}
            >
              Xem chuyện gì xảy ra
            </button>
            <button
              type="button"
              aria-pressed={practice}
              onClick={() => showPractice(true)}
            >
              Tự thực hành
            </button>
          </div>
        )}
      </header>
      {practice ? (
        <LabSession
          key={lab.id}
          lab={lab}
          session={sessions[lab.id] ?? startSession(lab)}
          lesson={
            <LabLessonPanel
              lesson={lab.lesson}
              intro={
                article && (
                  <p className="lab-article">
                    Đọc trước:{" "}
                    <Link to={`/articles/${article.slug}`}>
                      {article.title}
                    </Link>
                  </p>
                )
              }
            />
          }
          onChange={(session) =>
            setSessions((all) => ({ ...all, [lab.id]: session }))
          }
        />
      ) : (
        <StoryPlayer
          key={lab.id}
          lab={lab}
          onPractice={() => showPractice(true)}
        >
          {article && (
            <p className="story-article">
              Muốn biết vì sao người ta làm vậy?{" "}
              <Link to={`/articles/${article.slug}`}>{article.title}</Link>
            </p>
          )}
        </StoryPlayer>
      )}
    </LearningShell>
  );
}
