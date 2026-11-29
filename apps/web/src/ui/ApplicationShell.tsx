import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  GitBranch,
  Layers3,
  Network,
  Play,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";

const learningPaths = [
  {
    title: "Linux & Hệ điều hành",
    description: "Tiến trình, bộ nhớ và cách hệ điều hành phân bổ tài nguyên.",
    icon: TerminalSquare,
    color: "amber",
    level: "Nền tảng",
    lessonPath: "/workspace/linux-paths",
    lessonAction: "Bắt đầu học Linux",
  },
  {
    title: "Git & Kiểm soát phiên bản",
    description: "Theo dõi thay đổi, staging area và cấu trúc commit.",
    icon: GitBranch,
    color: "coral",
    level: "Nền tảng",
    lessonPath: "/workspace/git-staging",
    lessonAction: "Bắt đầu học Git",
  },
  {
    title: "Docker & Container",
    description:
      "Image, container, filesystem và mạng trong môi trường cô lập.",
    icon: Layers3,
    color: "blue",
    level: "Nền tảng",
    lessonPath: "/workspace/docker-lifecycle",
    lessonAction: "Bắt đầu học Docker",
  },
  {
    title: "Mạng máy tính",
    description: "DNS, TCP/IP và hành trình của một HTTP request.",
    icon: Network,
    color: "violet",
    level: "Nền tảng",
    lessonPath: "/workspace/network-request",
    lessonAction: "Bắt đầu học mạng",
  },
  {
    title: "Kubernetes",
    description: "Pod, scheduling, service discovery và trạng thái mong muốn.",
    icon: Layers3,
    color: "blue",
    level: "Sắp ra mắt",
  },
  {
    title: "CI/CD",
    description: "Build, kiểm thử và phân phối phần mềm qua các giai đoạn.",
    icon: Play,
    color: "green",
    level: "Sắp ra mắt",
  },
  {
    title: "Observability",
    description: "Kết nối logs, metrics và traces để tìm nguyên nhân sự cố.",
    icon: Activity,
    color: "coral",
    level: "Sắp ra mắt",
  },
  {
    title: "Hạ tầng dưới dạng mã",
    description: "Khai báo, kiểm tra và thay đổi hạ tầng có kiểm soát.",
    icon: ShieldCheck,
    color: "violet",
    level: "Sắp ra mắt",
  },
  {
    title: "HTTP & TLS",
    description: "Theo dõi kết nối, bắt tay bảo mật và vòng đời request.",
    icon: ArrowUpRight,
    color: "green",
    level: "Sắp ra mắt",
  },
  {
    title: "Cloud computing",
    description: "Tìm hiểu cách các thành phần hạ tầng phối hợp với nhau.",
    icon: ArrowDownLeft,
    color: "amber",
    level: "Sắp ra mắt",
  },
] as const;

function Wordmark() {
  return (
    <a className="wordmark" href="#trang-chu" aria-label="DevVisual, trang chủ">
      <span className="wordmark-icon" aria-hidden="true">
        D<span>.</span>
      </span>
      <span>
        dev<span className="wordmark-light">visual</span>
      </span>
    </a>
  );
}

export function ApplicationShell() {
  return (
    <div className="app-shell" id="trang-chu">
      <a className="skip-link" href="#main-content">
        Chuyển đến nội dung chính
      </a>
      <header className="topbar">
        <Wordmark />
        <nav className="primary-nav" aria-label="Điều hướng chính">
          <a
            className="nav-link nav-link-active"
            href="#lo-trinh"
            aria-current="page"
          >
            Lộ trình
          </a>
          <a className="nav-link" href="#cach-hoc">
            Cách học
          </a>
        </nav>
        <a className="topbar-action" href="/workspace">
          Mở phòng thực hành <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </header>

      <main id="main-content">
        <section className="hero-section" aria-labelledby="hero-heading">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" /> KHÔNG CHỈ HỌC LỆNH. HÃY HIỂU ĐIỀU
              GÌ XẢY RA.
            </p>
            <h1 id="hero-heading">
              Hiểu cách công nghệ <span>vận hành</span>
            </h1>
            <p className="hero-description">
              Khám phá bên trong Linux, Git, Docker và mạng máy tính thông qua
              mô phỏng trực quan. Từng bước đi từ câu lệnh đến những gì thực sự
              xảy ra bên dưới.
            </p>
            <a className="button-primary" href="#lo-trinh">
              Khám phá lộ trình <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <div className="hero-note">
              <span className="note-line" />
              Học bằng cách quan sát, thử nghiệm và kết nối các khái niệm.
            </div>
          </div>
          <div
            className="hero-art"
            aria-label="Sơ đồ trực quan mô tả một yêu cầu đi qua các lớp ứng dụng và hệ thống"
            role="img"
          >
            <div className="art-orbit orbit-outer" />
            <div className="art-orbit orbit-inner" />
            <div className="art-grid" />
            <div className="art-center">
              <span className="center-pulse" />
              <span className="center-label">SYSTEM</span>
              <span className="center-sub">STATE</span>
            </div>
            <div className="art-node node-request">
              <span className="node-connector" />
              <span className="node-kicker">01 / INPUT</span>
              <strong>Yêu cầu</strong>
              <code>GET /resource</code>
            </div>
            <div className="art-node node-runtime">
              <span className="node-connector" />
              <span className="node-kicker">02 / RUNTIME</span>
              <strong>Tiến trình</strong>
              <code>process → state</code>
            </div>
            <div className="art-node node-result">
              <span className="node-connector" />
              <span className="node-kicker">03 / RESULT</span>
              <strong>Trạng thái</strong>
              <code>event · 200 OK</code>
            </div>
            <div className="art-legend">
              <span>
                <i className="legend-blue" /> input
              </span>
              <span>
                <i className="legend-orange" /> transition
              </span>
              <span>
                <i className="legend-green" /> result
              </span>
            </div>
          </div>
          <div className="hero-footer">
            <span>01—10</span>
            <span>CÁC LĨNH VỰC ĐANG ĐƯỢC PHÁT TRIỂN</span>
            <span>VI / EN · MỞ RỘNG DẦN</span>
          </div>
        </section>

        <section
          className="learning-section"
          id="lo-trinh"
          aria-labelledby="paths-heading"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow section-eyebrow">BẮT ĐẦU TỪ NGUYÊN LÝ</p>
              <h2 id="paths-heading">Chọn điều bạn muốn hiểu</h2>
            </div>
            <p className="section-caption">
              Mỗi lộ trình sẽ kết nối khái niệm với những gì công cụ thực sự
              làm.
            </p>
          </div>
          <div className="path-grid">
            {learningPaths.map((path, index) => {
              const { title, description, icon: Icon, color, level } = path;
              const lesson = "lessonPath" in path ? path : null;
              return (
                <article className="path-card" key={title}>
                  <div className="path-card-top">
                    <span className={`path-icon path-icon-${color}`}>
                      <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span
                      className={`path-level path-level-${level === "Nền tảng" ? "available" : "planned"}`}
                    >
                      {lesson
                        ? "CÓ BÀI THỰC HÀNH"
                        : level === "Nền tảng"
                          ? "ĐANG ĐƯỢC PHÁT TRIỂN"
                          : "DỰ KIẾN"}
                    </span>
                  </div>
                  <p className="path-index">
                    {String(index + 1).padStart(2, "0")} <span>/ 10</span>
                  </p>
                  <h3>{title}</h3>
                  <p className="path-description">{description}</p>
                  <div className="path-card-footer">
                    {lesson ? (
                      <a className="path-lesson-link" href={lesson.lessonPath}>
                        {lesson.lessonAction}
                      </a>
                    ) : (
                      <span>{level}</span>
                    )}
                    <span className="path-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          className="approach-section"
          id="cach-hoc"
          aria-labelledby="approach-heading"
        >
          <div className="approach-mark" aria-hidden="true">
            <BookOpen size={22} />
            <span>3 BƯỚC</span>
          </div>
          <div className="approach-content">
            <p className="eyebrow section-eyebrow">CÁCH TIẾP CẬN</p>
            <h2 id="approach-heading">
              Từ câu lệnh đến cách hệ thống suy nghĩ.
            </h2>
          </div>
          <ol className="approach-steps">
            <li>
              <span>01</span>
              <strong>Quan sát</strong>
              <p>Xem cấu trúc bên trong thay đổi ra sao.</p>
            </li>
            <li>
              <span>02</span>
              <strong>Thử nghiệm</strong>
              <p>Thay đổi đầu vào trong mô hình an toàn.</p>
            </li>
            <li>
              <span>03</span>
              <strong>Kết nối</strong>
              <p>Hiểu vì sao trạng thái cuối cùng hình thành.</p>
            </li>
          </ol>
        </section>
      </main>

      <footer className="site-footer">
        <Wordmark />
        <p>Hiểu hệ thống. Từng bước một.</p>
        <a href="mailto:hello@devvisual.io">
          Liên hệ <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}
