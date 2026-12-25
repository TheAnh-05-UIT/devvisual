import { ArrowRight, TerminalSquare } from "lucide-react";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

const THEME_STORAGE_KEY = "devvisual-theme";
const SYSTEM_DARK_MEDIA = "(prefers-color-scheme: dark)";
type Theme = "system" | "light" | "dark";

function readSystemDark() {
  return window.matchMedia?.(SYSTEM_DARK_MEDIA).matches ?? false;
}

function watchSystemDark(listener: () => void) {
  const media = window.matchMedia?.(SYSTEM_DARK_MEDIA);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
}

function readTheme(): Theme {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (value === "light" || value === "dark") return value;
  } catch {
    // The system preference remains available if storage is blocked.
  }
  return "system";
}

export function LearningShell({
  page,
  children,
}: {
  page: "home" | "courses" | "course" | "workspace";
  children: ReactNode;
}) {
  const [theme, setTheme] = useState(readTheme);
  const systemDark = useSyncExternalStore(watchSystemDark, readSystemDark);
  const appearance =
    theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    const restoreTheme = (event: PageTransitionEvent) => {
      if (event.persisted) setTheme(readTheme());
    };
    window.addEventListener("pageshow", restoreTheme);
    return () => window.removeEventListener("pageshow", restoreTheme);
  }, []);

  function changeTheme(value: string) {
    if (value !== "system" && value !== "light" && value !== "dark") return;
    setTheme(value);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      // Keep the setting for this visit even if storage is blocked.
    }
  }

  return (
    <div className="learning-app" data-theme={appearance} data-page={page}>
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
              aria-current={
                page === "courses"
                  ? "page"
                  : page === "course"
                    ? "location"
                    : undefined
              }
            >
              Khóa học
            </a>
            <a
              href="/workspace"
              aria-current={page === "workspace" ? "location" : undefined}
            >
              Mở phòng thực hành
            </a>
          </nav>
          <label className="learning-theme">
            Giao diện
            <select
              value={theme}
              onChange={(event) => changeTheme(event.target.value)}
            >
              <option value="system">Hệ thống</option>
              <option value="light">Sáng</option>
              <option value="dark">Tối</option>
            </select>
          </label>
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
