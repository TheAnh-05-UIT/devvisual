import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useParams } from "react-router-dom";
import { LearningShell } from "../ui/LearningShell";
import type { GuidedWorkspaceDetails } from "../workspace/GuidedWorkspace";
import { courseLabel } from "./course-catalog";
import type {
  CourseLesson,
  GuidedLesson,
  PublishedLesson,
} from "./course-lessons";
import {
  findCourse,
  lessonPath,
  publishedLessons,
  type Course,
} from "./course-outlines";
import {
  dockerGuidePath,
  dockerGuides,
  type DockerGuide,
} from "./docker-guides";
import {
  LessonSources,
  QuickCheck,
  ScenarioCheck,
  TheoryContent,
  type ScenarioAttempt,
} from "./LessonReading";

const GuidedDockerWorkspace = lazy(async () => ({
  default: (await import("../workspace/GuidedDockerWorkspace"))
    .GuidedDockerWorkspace,
}));

const GuidedLinuxWorkspace = lazy(async () => ({
  default: (await import("../workspace/GuidedLinuxWorkspace"))
    .GuidedLinuxWorkspace,
}));

const GuidedGitWorkspace = lazy(async () => ({
  default: (await import("../workspace/GuidedGitWorkspace")).GuidedGitWorkspace,
}));

const GuidedNetworkWorkspace = lazy(async () => ({
  default: (await import("../workspace/GuidedNetworkWorkspace"))
    .GuidedNetworkWorkspace,
}));

function GuidedCoursePractice({
  guide,
  related,
  legacyDocker,
  ...details
}: GuidedWorkspaceDetails & {
  guide: GuidedLesson | DockerGuide;
  related: readonly GuidedLesson[];
  legacyDocker: boolean;
}) {
  if (!("domain" in guide)) {
    return (
      <GuidedDockerWorkspace
        {...details}
        guide={guide}
        relatedGuides={
          legacyDocker
            ? dockerGuides
            : related.filter(
                (entry): entry is GuidedLesson & DockerGuide =>
                  !("domain" in entry),
              )
        }
      />
    );
  }

  switch (guide.domain) {
    case "git":
      return (
        <GuidedGitWorkspace
          {...details}
          guide={guide}
          relatedGuides={related.filter(
            (entry) => "domain" in entry && entry.domain === "git",
          )}
        />
      );
    case "linux":
      return (
        <GuidedLinuxWorkspace
          {...details}
          guide={guide}
          relatedGuides={related.filter(
            (entry) => "domain" in entry && entry.domain === "linux",
          )}
        />
      );
    case "networking":
      return (
        <GuidedNetworkWorkspace
          {...details}
          guide={guide}
          relatedGuides={related.filter(
            (entry) => "domain" in entry && entry.domain === "networking",
          )}
        />
      );
  }
}

function CoursePageFrame({
  title,
  course,
  children,
}: {
  title: string;
  course?: Course;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | DevVisual`;
    heading.current?.focus();
    return () => {
      document.title = previous;
    };
  }, [title]);

  return (
    <LearningShell page="course">
      <nav className="course-breadcrumb" aria-label="Đường dẫn khóa học">
        <ol role="list">
          <li>
            <Link to="/courses">Khóa học</Link>
          </li>
          {course && (
            <li>
              <ChevronRight size={16} aria-hidden="true" />
              <Link to={`/courses/${course.topic.slug}`}>
                {courseLabel[course.topic.slug]}
              </Link>
            </li>
          )}
          <li>
            <ChevronRight size={16} aria-hidden="true" />
            <span aria-current="page">{title}</span>
          </li>
        </ol>
      </nav>
      <header className="learning-intro course-intro">
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
      </header>
      {children}
    </LearningShell>
  );
}

function CourseOverview({
  course,
  start,
}: {
  course: Course;
  start: PublishedLesson | undefined;
}) {
  return (
    <CoursePageFrame title={course.topic.title}>
      <div className="course-overview">
        <section className="course-overview-summary" aria-label="Tổng quan">
          <p className="course-status">
            {start ? "Có lộ trình đầy đủ" : "Có bài mô phỏng"}
          </p>
          <p>{course.audience}</p>
          {start ? (
            <Link className="learning-button" to={lessonPath(course, start)}>
              Đọc bài đầu tiên <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ) : (
            <a className="learning-button" href={course.topic.labPath}>
              {course.topic.labAction}{" "}
              <ArrowRight size={18} aria-hidden="true" />
            </a>
          )}
        </section>
        <section
          className="learning-card course-prerequisites"
          aria-labelledby="prerequisites"
        >
          <h2 id="prerequisites">Kiến thức cần có</h2>
          <p>{course.prerequisites}</p>
        </section>
      </div>
      <section
        className="learning-section course-objectives"
        aria-labelledby="objectives"
      >
        <h2 id="objectives">Mục tiêu học tập</h2>
        <ul>
          {course.objectives.map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      </section>
      <section className="learning-section" aria-labelledby="outline">
        <h2 id="outline">Nội dung theo mô-đun</h2>
        <div className="course-modules">
          {course.modules.map((module) => (
            <section className="learning-card course-module" key={module.title}>
              <h3>{module.title}</h3>
              <ul role="list">
                {module.lessons.map((lesson) => (
                  <li key={lesson.title}>
                    <LessonEntry course={course} lesson={lesson} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
      {course.topic.slug === "docker" && (
        <>
          <section
            className="learning-section"
            aria-labelledby="guided-practice"
          >
            <h2 id="guided-practice">Thực hành ngắn có hướng dẫn</h2>
            <ul className="learning-grid" role="list">
              {dockerGuides.map((guide) => (
                <li className="learning-card" key={guide.slug}>
                  <h3>{guide.title}</h3>
                  <p>{guide.objective}</p>
                  <Link className="learning-link" to={dockerGuidePath(guide)}>
                    Mở bài · {guide.title}{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      {course.standalone && (
        <section
          className="learning-section course-module"
          aria-labelledby="standalone-practice"
        >
          <h2 id="standalone-practice">Mô phỏng độc lập</h2>
          <ul role="list">
            {course.standalone.map(({ title, href }) => (
              <li key={href}>
                <a href={href}>{title}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </CoursePageFrame>
  );
}

const lessonKind = {
  theory: "Bài đọc",
  guided: "Thực hành có hướng dẫn",
  assessment: "Kiểm tra kiến thức",
};

function LessonEntry({
  course,
  lesson,
}: {
  course: Course;
  lesson: CourseLesson;
}) {
  if ("slug" in lesson) {
    return (
      <>
        <Link to={lessonPath(course, lesson)}>{lesson.title}</Link>
        <span>{lessonKind[lesson.kind]}</span>
      </>
    );
  }
  if (lesson.kind === "practice") {
    return (
      <>
        <a href={lesson.href}>{lesson.title}</a>
        <span>Mô phỏng</span>
      </>
    );
  }
  return (
    <>
      <span>{lesson.title}</span>
      <span>Dự kiến</span>
    </>
  );
}

function LessonSequence({
  course,
  previous,
  next,
}: {
  course: Course;
  previous: PublishedLesson | undefined;
  next: PublishedLesson | undefined;
}) {
  return (
    <nav className="reader-sequence" aria-label="Điều hướng bài học">
      {previous && (
        <Link className="reader-previous" to={lessonPath(course, previous)}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>
            <small>Bài trước</small>
            {previous.title}
          </span>
        </Link>
      )}
      {next ? (
        <Link to={lessonPath(course, next)}>
          <span>
            <small>Bài tiếp theo</small>
            {next.title}
          </span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      ) : (
        <Link to={`/courses/${course.topic.slug}`}>
          Về lộ trình {courseLabel[course.topic.slug]}{" "}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}

function LessonReader({
  course,
  lessons,
  lesson,
  sequence,
  position,
  responses,
  updateResponse,
}: {
  course: Course;
  lessons: PublishedLesson[];
  lesson: Exclude<PublishedLesson, { kind: "guided" }>;
  sequence: ReactNode;
  position: string;
  responses: Readonly<Partial<Record<string, ScenarioAttempt>>>;
  updateResponse: (id: string, attempt: ScenarioAttempt) => void;
}) {
  return (
    <CoursePageFrame title={lesson.title} course={course}>
      <div className="course-reader-layout">
        <article className="course-reader">
          <p className="course-status">{position}</p>
          <section
            className="learning-card reader-objective"
            aria-labelledby="lesson-objective"
          >
            <h2 id="lesson-objective">Mục tiêu bài học</h2>
            <p>{lesson.objective}</p>
            <p>
              <strong>Chuẩn bị</strong> {lesson.prerequisites}
            </p>
          </section>
          {lesson.kind === "theory" ? (
            <TheoryContent lesson={lesson} />
          ) : (
            <>
              {lesson.scenarios.map((scenario) => {
                const id = lessonPath(course, lesson) + "/" + scenario.id;
                return (
                  <ScenarioCheck
                    key={id}
                    scenario={scenario}
                    retryTo={lessonPath(course, { slug: scenario.retrySlug })}
                    attempt={responses[id]}
                    update={(attempt) => updateResponse(id, attempt)}
                  />
                );
              })}
              <section className="reader-section">
                <h2>Vận dụng khi làm việc</h2>
                <p>{lesson.takeaway}</p>
                <p>
                  Đọc tiếp theo nhu cầu của bạn:{" "}
                  <Link to="/courses/linux">kiến thức Linux</Link> hoặc{" "}
                  <Link to="/courses/networking">nền tảng mạng</Link>.
                </p>
              </section>
            </>
          )}
          <LessonSources sources={lesson.sources} />
          {lesson.slug === "docker-architecture" && (
            <Link
              className="learning-link"
              to={dockerGuidePath(dockerGuides[0])}
            >
              Bắt đầu thực hành có hướng dẫn{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
          {sequence}
        </article>
        <nav
          className="learning-card reader-outline"
          aria-labelledby="course-lesson-outline"
        >
          <h2 id="course-lesson-outline">Bài trong lộ trình</h2>
          <ol>
            {lessons.map((entry) => (
              <li key={entry.slug}>
                <Link
                  to={lessonPath(course, entry)}
                  aria-current={entry === lesson ? "page" : undefined}
                >
                  {entry.title}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </CoursePageFrame>
  );
}

export function CoursePages() {
  const { courseSlug, lessonSlug, "*": unmatched } = useParams();
  const course = findCourse(courseSlug);
  const [responses, setResponses] = useState<
    Partial<Record<string, ScenarioAttempt>>
  >({});
  if (!course) {
    return (
      <CoursePageFrame title="Không tìm thấy khóa học">
        <div className="course-recovery">
          <p>
            Lộ trình này chưa có trong danh mục. Bạn có thể chọn một chủ đề đang
            có hoặc vào phòng thực hành.
          </p>
          <Link className="learning-button" to="/courses">
            Về danh mục khóa học
          </Link>
        </div>
      </CoursePageFrame>
    );
  }

  const lessons = publishedLessons(course);
  if (!lessonSlug && !unmatched)
    return <CourseOverview course={course} start={lessons[0]} />;

  const index = lessons.findIndex((entry) => entry.slug === lessonSlug);
  const lesson = lessons[index];
  const position = `Bài ${index + 1}/${lessons.length}`;
  const sequence = lesson && (
    <LessonSequence
      course={course}
      previous={lessons[index - 1]}
      next={lessons[index + 1]}
    />
  );
  const guided = lesson?.kind === "guided" ? lesson : null;
  const guide =
    guided ??
    (course.topic.slug === "docker"
      ? dockerGuides.find((entry) => entry.slug === lessonSlug)
      : undefined);

  if (guide) {
    const related = lessons.filter((entry) => entry.kind === "guided");
    const details = guided
      ? {
          sequence,
          position,
          context: (
            <>
              <p>
                <strong>Chuẩn bị</strong> {guided.prerequisites}
              </p>
              <p>{guided.context}</p>
            </>
          ),
          reading: (
            <>
              <QuickCheck check={guided.check} />
              <LessonSources sources={guided.sources} />
              {guided.labId === "docker-resources" && (
                <Link
                  className="learning-link"
                  to={lessonPath(course, { slug: "diagnose-service" })}
                >
                  Mở bài chẩn đoán <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
            </>
          ),
        }
      : {};
    return (
      <Suspense
        fallback={
          <main className="not-found">
            <p role="status">Đang mở bài thực hành…</p>
          </main>
        }
      >
        <GuidedCoursePractice
          {...details}
          guide={guide}
          related={related}
          legacyDocker={!guided}
        />
      </Suspense>
    );
  }

  if (lesson && lesson.kind !== "guided") {
    return (
      <LessonReader
        course={course}
        lessons={lessons}
        lesson={lesson}
        sequence={sequence}
        position={position}
        responses={responses}
        updateResponse={(id, attempt) =>
          setResponses((prior) => ({ ...prior, [id]: attempt }))
        }
      />
    );
  }
  return (
    <CoursePageFrame title="Không tìm thấy bài học" course={course}>
      <div className="course-recovery">
        <p>Bài học này chưa có sẵn. Mở lại lộ trình để xem những bài đã có.</p>
        <Link className="learning-button" to={`/courses/${course.topic.slug}`}>
          Về lộ trình {courseLabel[course.topic.slug]}
        </Link>
      </div>
    </CoursePageFrame>
  );
}
