import { ArrowRight, TerminalSquare } from "lucide-react";
import type { ReactNode } from "react";

export function LearningShell({
  page,
  children,
}: {
  page: "home" | "courses";
  children: ReactNode;
}) {
  return (
    <div className="learning-app">
      <a className="skip-link" href="#main-content">
        Chuyển đến nội dung chính
      </a>
      <header className="learning-topbar">
        <div className="learning-width learning-topbar-inner">
          <a
            className="learning-wordmark"
            href="/"
            aria-label="DevVisual, trang chủ"
          >
            <TerminalSquare size={25} aria-hidden="true" /> DevVisual
          </a>
          <nav className="learning-nav" aria-label="Điều hướng chính">
            <a
              href="/courses"
              aria-current={page === "courses" ? "page" : undefined}
            >
              Khóa học
            </a>
            <a href="/workspace">Mở phòng thực hành</a>
          </nav>
        </div>
      </header>
      <main className="learning-width" id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="learning-width learning-footer">
        <a href="/">DevVisual</a>
        <a href="mailto:hello@devvisual.io">
          Liên hệ <ArrowRight size={16} aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}
