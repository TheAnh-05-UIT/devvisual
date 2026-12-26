import { lazy, Suspense } from "react";
import { practiceTopics } from "../learning/course-catalog";
import "./home.css";
import { LearningShell } from "./LearningShell";

// The simulator is the largest part of the site, so the text comes first.
const HomeDemo = lazy(() => import("./HomeDemo"));

export function ApplicationShell() {
  return (
    <LearningShell page="home">
      <div className="home-hero">
        <div className="home-lead">
          <h1>Hiểu cách công nghệ vận hành</h1>
          <div>
            <p>
              Đây là một file <span translate="no">docker-compose.yml</span>{" "}
              chạy mô phỏng. Tắt db và xem service nào hỏng theo.
            </p>
            <p className="home-links">
              <a className="home-link" href="/courses">
                Khám phá khóa học
              </a>
              <a className="home-link" href="/articles">
                Đọc các bài viết
              </a>
            </p>
          </div>
        </div>
        <section className="home-demo" aria-label="Sơ đồ Compose chạy thử">
          <Suspense fallback={<p className="home-loading">Đang mở sơ đồ…</p>}>
            <HomeDemo />
          </Suspense>
        </section>
      </div>

      <section
        className="home-topics"
        id="lo-trinh"
        aria-labelledby="paths-heading"
      >
        <h2 id="paths-heading">Chọn điều bạn muốn hiểu</h2>
        <ul role="list">
          {practiceTopics.map((topic) => (
            <li key={topic.slug}>
              <h3>
                <a href={`/courses/${topic.slug}`}>{topic.title}</a>
              </h3>
              <p>{topic.outcome}</p>
              <a className="home-link" href={topic.labPath}>
                {topic.labAction}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </LearningShell>
  );
}
