import { lazy, Suspense, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import "../story/cards.css";
import { LearningShell } from "../ui/LearningShell";
import { findCourse, publishedLessons } from "./course-outlines";
import { courseLabel, plannedTopics, practiceTopics } from "./course-catalog";

const LabCover = lazy(() => import("../story/LabCover"));

export function CourseCatalogPage() {
  const { hash } = useLocation();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Khóa học | DevVisual";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    const slug = hash.slice(1);
    const target = practiceTopics.some((topic) => topic.slug === slug)
      ? document.getElementById(slug)
      : null;
    if (hash === "#main-content") return;
    (target ?? heading.current)?.focus();
  }, [hash]);

  return (
    <LearningShell page="courses">
      <header className="learning-intro catalog-intro">
        <h1 ref={heading} tabIndex={-1}>
          Khóa học
        </h1>
        <p>
          Mỗi khóa đi từ một câu hỏi tới bài đọc và bài tự làm. Chưa biết chọn
          gì thì bắt đầu với Mạng máy tính.
        </p>
      </header>
      <section className="learning-section" aria-labelledby="practice-heading">
        <h2 id="practice-heading">Có thể thực hành</h2>
        <ul className="learning-grid" role="list">
          {practiceTopics.map(
            ({ slug, title, outcome, labPath, labAction }) => (
              <li key={slug}>
                <article
                  className="learning-card"
                  id={slug}
                  tabIndex={-1}
                  aria-labelledby={`course-${slug}`}
                >
                  <Suspense
                    fallback={<span className="pic-cover" data-empty="" />}
                  >
                    <LabCover lab={labPath.slice("/workspace/".length)} />
                  </Suspense>
                  <p className="course-status">
                    {publishedLessons(findCourse(slug)!).length
                      ? "Có lộ trình đầy đủ"
                      : "Có bài viết và mô phỏng"}
                  </p>
                  <h3 id={`course-${slug}`}>{title}</h3>
                  <p>{outcome}</p>
                  <p className="course-links">
                    <Link className="learning-link" to={`/courses/${slug}`}>
                      Xem lộ trình {courseLabel[slug]}
                    </Link>
                    <a className="learning-link" href={labPath}>
                      {labAction}
                    </a>
                  </p>
                </article>
              </li>
            ),
          )}
        </ul>
      </section>
      <section className="learning-section" aria-labelledby="planned-heading">
        <h2 id="planned-heading">Dự kiến</h2>
        <ul className="learning-grid planned-grid" role="list">
          {plannedTopics.map(({ title, outcome }) => (
            <li className="learning-card" key={title}>
              <h3>{title}</h3>
              <p>{outcome}</p>
            </li>
          ))}
        </ul>
      </section>
    </LearningShell>
  );
}
