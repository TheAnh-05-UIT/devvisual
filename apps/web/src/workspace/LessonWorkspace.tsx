import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { articleForLab } from "../learning/article-catalog";
import LabCards from "../story/LabCards";
import { StoryPlayer } from "../story/StoryPlayer";
import { LearningShell } from "../ui/LearningShell";
import { labGroups, registeredLabs } from "../visualization/tool-registry";
import { startSession, type Session } from "./lab-session";
import { LabLessonPanel } from "./LabLessonPanel";
import { LabSession } from "./LabSession";

/** Labs with a story. The two warm-up labs are part of the first steps. */
const questionGroups = [...labGroups]
  .map(([group, labs]) => [group, labs.filter(({ story }) => story)] as const)
  .filter(([, labs]) => labs.length);

function FirstSteps() {
  return (
    <section className="first-steps" aria-labelledby="first-steps">
      <h2 id="first-steps">Bắt đầu từ đâu?</h2>
      <ol>
        <li>
          <Link to="/workspace/network-request">Đi qua ba cửa của một web</Link>
          . Không cần biết gì trước.
        </li>
        <li>
          <Link to="/workspace/linux-paths">Đứng đúng chỗ trên máy chủ</Link>.
          Mọi công cụ khác đều chạy ở đó.
        </li>
        <li>
          <Link to="/workspace/docker-lifecycle">Đúc hộp từ khuôn</Link>. Cách
          đóng gói mà các bài sau dùng lại.
        </li>
      </ol>
      <details>
        <summary>Cách dùng một bài</summary>
        <p>
          Bấm nút đậm để xem từng cảnh. Muốn tự gõ lệnh thì chọn “Tự thực hành”,
          rồi dùng nút Bước trước và Bước sau để tua lại.
        </p>
        <p>
          Chưa quen gõ lệnh? Thử với một con số:{" "}
          <Link to="/workspace/command-state">Lệnh và trạng thái</Link>, rồi{" "}
          <Link to="/workspace/event-playback">Sự kiện và phát lại</Link>.
        </p>
      </details>
    </section>
  );
}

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
              : "Bạn từng gặp chuyện nào? Chọn một câu hỏi rồi bấm để xem bên trong."}
          </p>
          {!lessonId && <FirstSteps />}
          <nav aria-label="Danh sách bài học">
            {questionGroups.map(([group, items]) => (
              <section
                data-labs={Math.min(items.length, 3)}
                key={group}
                aria-label={group}
              >
                <h2>{group}</h2>
                <LabCards
                  labs={items.map(({ id, title }) => ({ id, note: title }))}
                />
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
              Đọc thêm:{" "}
              <Link to={`/articles/${article.slug}`}>{article.title}</Link>
            </p>
          )}
        </StoryPlayer>
      )}
    </LearningShell>
  );
}
