import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { LearningShell } from "../ui/LearningShell";
import { courseLabel, plannedTopics, practiceTopics } from "./course-catalog";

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
        <p>Chọn một chủ đề, xem mục tiêu học và thử bài mô phỏng đang có.</p>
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
                  <p className="course-status">
                    {slug === "docker" || slug === "linux" || slug === "git"
                      ? "Có lộ trình đầy đủ"
                      : "Có bài mô phỏng"}
                  </p>
                  <h3 id={`course-${slug}`}>{title}</h3>
                  <p>{outcome}</p>
                  <Link className="learning-link" to={`/courses/${slug}`}>
                    Xem lộ trình {courseLabel[slug]}{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <a className="learning-link" href={labPath}>
                    {labAction} <ArrowRight size={16} aria-hidden="true" />
                  </a>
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
