import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LearningShell } from "../ui/LearningShell";
import { registeredLabs } from "../visualization/tool-registry";
import { startSession, type Session } from "./lab-session";
import { LabLessonPanel } from "./LabLessonPanel";
import { LabSession } from "./LabSession";

const labs = [...registeredLabs.values()];

export function LessonWorkspace() {
  const { lessonId } = useParams();
  const [sessions, setSessions] = useState<Partial<Record<string, Session>>>(
    {},
  );
  const lab = lessonId ? registeredLabs.get(lessonId) : labs[0];
  const heading = useRef<HTMLHeadingElement>(null);
  const lessons = useRef<HTMLUListElement>(null);
  const priorLab = useRef(lab?.id);

  useEffect(() => {
    const link = lessons.current?.querySelector<HTMLElement>("[aria-current]");
    if (link && lessons.current)
      lessons.current.scrollLeft =
        link.offsetLeft - (lessons.current.clientWidth - link.offsetWidth) / 2;
  }, [lab]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${lab?.title ?? "Không tìm thấy bài học"} | DevVisual`;
    if (priorLab.current !== lab?.id) heading.current?.focus();
    priorLab.current = lab?.id;
    return () => {
      document.title = previousTitle;
    };
  }, [lab]);

  return (
    <LearningShell page="workspace">
      <nav className="lab-lessons" aria-label="Danh sách bài học">
        <ul ref={lessons}>
          {labs.map(({ id, title }) => (
            <li key={id}>
              <Link
                to={`/workspace/${id}`}
                aria-current={lab?.id === id ? "page" : undefined}
              >
                {title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <header className="lab-intro">
        <div>
          {lab && <p className="lab-topic">{lab.topic}</p>}
          <h1 ref={heading} tabIndex={-1}>
            {lab?.title ?? "Không tìm thấy bài học"}
          </h1>
          <p>
            {lab?.description ??
              "Chọn một bài trong danh sách để bắt đầu thực hành."}
          </p>
        </div>
        <a className="lab-back" href="/#lo-trinh">
          <ArrowLeft size={16} aria-hidden="true" /> Về lộ trình
        </a>
      </header>
      {lab && (
        <LabSession
          key={lab.id}
          lab={lab}
          session={sessions[lab.id] ?? startSession(lab)}
          lesson={<LabLessonPanel lesson={lab.lesson} />}
          onChange={(session) =>
            setSessions((all) => ({ ...all, [lab.id]: session }))
          }
        />
      )}
    </LearningShell>
  );
}
