import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import "./home.css";
import { LearningShell } from "./LearningShell";

// The simulator is the largest part of the site, so the text comes first.
const HomeDemo = lazy(() => import("./HomeDemo"));
const LabCards = lazy(() => import("../story/LabCards"));

/** One question from each part of the site. */
const QUESTIONS = [
  { id: "tcp-retransmission", note: "Mạng" },
  { id: "kubernetes-self-healing", note: "Kubernetes" },
  { id: "git-branches", note: "Git" },
  { id: "docker-resources", note: "Docker" },
  { id: "linux-permissions", note: "Linux" },
  { id: "network-request", note: "Mạng" },
  { id: "terraform-plan", note: "Terraform" },
  { id: "prometheus-alerts", note: "Prometheus" },
  { id: "cicd-pipeline", note: "CI/CD" },
];

export function ApplicationShell() {
  return (
    <LearningShell page="home">
      <header className="home-lead">
        <h1>Vì sao đơn “đã&nbsp;lưu” vẫn biến mất?</h1>
        <p>Nhìn vào bên trong công cụ DevOps, bấm thử và làm hỏng nó.</p>
      </header>
      <Suspense
        fallback={
          <p className="home-loading" role="status">
            Đang mở hình…
          </p>
        }
      >
        <HomeDemo />
      </Suspense>

      <section
        className="home-questions"
        id="lo-trinh"
        aria-labelledby="questions-heading"
      >
        <h2 id="questions-heading">Bạn từng gặp chuyện nào?</h2>
        <Suspense fallback={<p className="home-cards-loading" />}>
          <LabCards labs={QUESTIONS} />
        </Suspense>
        <p className="home-links">
          <Link to="/workspace">Xem tất cả câu hỏi</Link>
          <Link to="/articles">Đọc các bài viết</Link>
          <Link to="/courses">Khám phá khóa học</Link>
        </p>
      </section>
    </LearningShell>
  );
}
