import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { LearningShell } from "../ui/LearningShell";
import { courseLabel } from "./course-catalog";
import {
  findCourse,
  lessonPath,
  type Course,
  type CourseLesson,
  type TheoryLesson,
} from "./course-outlines";
import { dockerGuidePath, dockerGuides } from "./docker-guides";

const GuidedDockerWorkspace = lazy(async () => ({
  default: (await import("../workspace/GuidedDockerWorkspace"))
    .GuidedDockerWorkspace,
}));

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
  previews,
}: {
  course: Course;
  previews: TheoryLesson[];
}) {
  const start = previews[0];

  return (
    <CoursePageFrame title={course.topic.title}>
      <div className="course-overview">
        <section className="course-overview-summary" aria-label="Tổng quan">
          <p className="course-status">
            {start ? "Lộ trình xem trước" : "Có bài mô phỏng"}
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
      {course.topic.slug === "docker" && (
        <section className="learning-section" aria-labelledby="guided-practice">
          <h2 id="guided-practice">Thực hành có hướng dẫn</h2>
          <ul className="learning-grid" role="list">
            {dockerGuides.map((guide) => (
              <li className="learning-card" key={guide.slug}>
                <h3>{guide.title}</h3>
                <p>{guide.objective}</p>
                <Link className="learning-link" to={dockerGuidePath(guide)}>
                  Mở bài · {guide.title}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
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
    </CoursePageFrame>
  );
}

function LessonEntry({
  course,
  lesson,
}: {
  course: Course;
  lesson: CourseLesson;
}) {
  if (lesson.kind === "theory") {
    return (
      <>
        <Link to={lessonPath(course, lesson)}>{lesson.title}</Link>
        <span>Bài đọc xem trước</span>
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

function TheoryReader({
  course,
  previews,
  index,
}: {
  course: Course;
  previews: TheoryLesson[];
  index: number;
}) {
  const lesson = previews[index]!;
  const previous = previews[index - 1];
  const next = previews[index + 1];
  const practice = course.modules
    .flatMap((module) => module.lessons)
    .find((item) => item.kind === "practice");
  return (
    <CoursePageFrame title={lesson.title} course={course}>
      <div className="course-reader-layout">
        <article className="course-reader">
          <p className="course-status">
            Bài đọc xem trước {index + 1}/{previews.length}
          </p>
          <section
            className="learning-card reader-objective"
            aria-labelledby="lesson-objective"
          >
            <h2 id="lesson-objective">Mục tiêu bài đọc</h2>
            <p>{lesson.objective}</p>
          </section>
          {lesson.sections.map((section) => (
            <section className="reader-section" key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.text}</p>
            </section>
          ))}
          <section className="reader-section">
            <h2>Đọc thêm</h2>
            <ul>
              {lesson.sources.map(({ label, href }) => (
                <li key={href}>
                  <a href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </section>
          <nav className="reader-sequence" aria-label="Thứ tự bài đọc">
            {previous && (
              <Link
                className="reader-previous"
                to={lessonPath(course, previous)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>
                  <small>Bài trước</small>
                  {previous.title}
                </span>
              </Link>
            )}
            {next && (
              <Link to={lessonPath(course, next)}>
                <span>
                  <small>Bài tiếp theo</small>
                  {next.title}
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
            {!next && course.topic.slug === "docker" && (
              <Link to={dockerGuidePath(dockerGuides[0])}>
                <span>Bắt đầu thực hành có hướng dẫn</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
            {!next && practice && (
              <a href={practice.href}>
                <span>
                  Thử mô phỏng {practice.title.toLocaleLowerCase("vi")}
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            )}
          </nav>
        </article>
        <nav
          className="learning-card reader-outline"
          aria-labelledby="preview-outline"
        >
          <h2 id="preview-outline">Bài đọc trong lộ trình</h2>
          <ol>
            {previews.map((entry) => (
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

  const guide =
    course.topic.slug === "docker"
      ? dockerGuides.find((practice) => practice.slug === lessonSlug)
      : undefined;
  if (guide) {
    return (
      <Suspense
        fallback={
          <main className="not-found">
            <p role="status">Đang mở bài thực hành…</p>
          </main>
        }
      >
        <GuidedDockerWorkspace guide={guide} />
      </Suspense>
    );
  }

  const previews = course.modules.flatMap((module) =>
    module.lessons.filter((lesson) => lesson.kind === "theory"),
  );
  if (!lessonSlug && !unmatched)
    return <CourseOverview course={course} previews={previews} />;

  const index = previews.findIndex((lesson) => lesson.slug === lessonSlug);
  if (index === -1) {
    return (
      <CoursePageFrame title="Không tìm thấy bài đọc" course={course}>
        <div className="course-recovery">
          <p>
            Bài đọc này chưa có sẵn. Mở lại lộ trình để xem những bài đã có.
          </p>
          <Link
            className="learning-button"
            to={`/courses/${course.topic.slug}`}
          >
            Về lộ trình {courseLabel[course.topic.slug]}
          </Link>
        </div>
      </CoursePageFrame>
    );
  }

  return <TheoryReader course={course} previews={previews} index={index} />;
}
