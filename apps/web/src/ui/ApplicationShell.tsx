import { ArrowRight, Box, Play } from "lucide-react";
import { dockerTopic, practiceTopics } from "../learning/course-catalog";
import { LearningShell } from "./LearningShell";

export function ApplicationShell() {
  return (
    <LearningShell page="home">
      <section className="learning-hero" aria-labelledby="hero-heading">
        <div className="learning-intro">
          <h1 id="hero-heading">Hiểu cách công nghệ vận hành</h1>
          <p>
            Học Linux, Git, Docker và mạng máy tính qua các mô hình tương tác.
            Tìm hiểu khái niệm, rồi quan sát hệ thống thay đổi sau từng lệnh.
          </p>
          <a className="learning-button" href="/courses">
            Khám phá khóa học <ArrowRight size={18} aria-hidden="true" />
          </a>
        </div>

        <aside className="learning-feature" aria-labelledby="featured-heading">
          <p className="course-status">Có bài mô phỏng</p>
          <h2 id="featured-heading">{dockerTopic.title}</h2>
          <p>{dockerTopic.outcome}</p>
          <div className="learning-demo">
            <span>
              <Box size={18} aria-hidden="true" /> Image
            </span>
            <ArrowRight size={18} aria-hidden="true" />
            <span>
              <Play size={18} aria-hidden="true" /> Container
            </span>
          </div>
          <a className="learning-link" href="/courses/docker">
            Xem chủ đề Docker <ArrowRight size={18} aria-hidden="true" />
          </a>
        </aside>
      </section>

      <section
        className="learning-section learning-feature"
        aria-labelledby="compose-heading"
      >
        <h2 id="compose-heading">Bạn đang có một file docker-compose.yml?</h2>
        <p>
          Dán vào đây để xem service nào chạy trước, ai gọi được ai và điều gì
          xảy ra khi một service tắt. File được đọc ngay trong trình duyệt.
        </p>
        <a className="learning-link" href="/workspace/docker-compose">
          Xem file Compose hoạt động <ArrowRight size={18} aria-hidden="true" />
        </a>
      </section>

      <section
        className="learning-section"
        id="lo-trinh"
        aria-labelledby="paths-heading"
      >
        <h2 id="paths-heading">Chọn điều bạn muốn hiểu</h2>
        <p>Mở bài mô phỏng để luyện tập ngay trong trình duyệt.</p>
        <ul className="learning-grid" role="list">
          {practiceTopics.map((topic) => (
            <li className="learning-card" key={topic.slug}>
              <h3>{topic.title}</h3>
              <p>{topic.outcome}</p>
              <a className="learning-link" href={topic.labPath}>
                {topic.labAction}
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </LearningShell>
  );
}
