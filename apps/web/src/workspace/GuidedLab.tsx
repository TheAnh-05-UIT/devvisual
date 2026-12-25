import { useState } from "react";
import { Link } from "react-router-dom";
import type { CourseSlug } from "../learning/course-catalog";
import { courseLabel } from "../learning/course-catalog";
import type { GuideDefinition } from "../learning/course-lessons";
import { registeredLabs } from "../visualization/tool-registry";
import {
  GuidedWorkspace,
  type GuidedWorkspaceDetails,
} from "./GuidedWorkspace";
import { startSession, type Session } from "./lab-session";
import { LabSession } from "./LabSession";

type Attempt = Readonly<{ session: Session; completed: number }>;

/** Runs any guide against the registered lab it names. */
export function GuidedLab({
  guide,
  relatedGuides,
  course,
  ...details
}: GuidedWorkspaceDetails & {
  guide: GuideDefinition & Readonly<{ completion?: string }>;
  relatedGuides: readonly GuideDefinition[];
  course: CourseSlug;
}) {
  const [attempts, setAttempts] = useState<Partial<Record<string, Attempt>>>(
    {},
  );
  const lab = registeredLabs.get(guide.labId);
  if (!lab) {
    return (
      <main className="not-found" id="main-content">
        <h1>Không tìm thấy bài mô phỏng</h1>
        <Link to={`/courses/${course}`}>Về lộ trình {courseLabel[course]}</Link>
      </main>
    );
  }
  const key = `${course}:${guide.slug}:${guide.labId}`;
  const attempt = attempts[key] ?? {
    session: startSession(lab),
    completed: 0,
  };
  return (
    <GuidedWorkspace
      {...details}
      guide={guide}
      relatedGuides={relatedGuides}
      course={course}
      completed={attempt.completed}
      completion={guide.completion}
      session={({ guidance, examples }) => (
        <LabSession
          key={key}
          lab={lab}
          session={attempt.session}
          aside={guidance}
          examples={examples}
          onChange={(session, run) =>
            setAttempts((all) => ({
              ...all,
              [key]: {
                session,
                completed: run
                  ? (lab.advanceGuide?.(
                      guide,
                      attempt.completed,
                      run.source,
                      run.result,
                      run.before,
                    ) ?? attempt.completed)
                  : 0,
              },
            }))
          }
        />
      )}
    />
  );
}
