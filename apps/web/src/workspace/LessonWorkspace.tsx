import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { articleForLab } from "../learning/article-catalog";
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
  const title =
    lab?.title ?? (lessonId ? "Không tìm thấy bài học" : "Phòng thực hành");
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
      <header className="lab-title">
        <Link to="/workspace">
          <ArrowLeft size={16} aria-hidden="true" /> Các bài
        </Link>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <p>{lab.description}</p>
        <nav aria-label="Trong trang này">
          <a href="#timeline-title">Sự kiện</a>
          <a href="#state-title">Trạng thái</a>
          <a href="#guide-title">Bài học</a>
        </nav>
      </header>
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
                  <Link to={`/articles/${article.slug}`}>{article.title}</Link>
                </p>
              )
            }
          />
        }
        onChange={(session) =>
          setSessions((all) => ({ ...all, [lab.id]: session }))
        }
      />
    </LearningShell>
  );
}
