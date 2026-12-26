import { SunMoon } from "lucide-react";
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
  page: "home" | "articles" | "courses" | "course" | "workspace";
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

  // Scrollbars, the area behind the page and the browser bar follow the theme.
  useEffect(() => {
    const root = document.documentElement;
    const ground = appearance === "dark" ? "#131519" : "#ffffff";
    root.style.colorScheme = appearance;
    root.style.background = ground;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", ground);
  }, [appearance]);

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
      <header className="site-bar">
        <a className="site-name" href="/" aria-label="DevVisual, trang chủ">
          <svg viewBox="0 0 26 20" aria-hidden="true">
            <rect width="17" height="20" rx="4" fill="var(--net-1)" />
            <rect
              x="9"
              width="17"
              height="20"
              rx="4"
              fill="var(--net-2)"
              style={{ mixBlendMode: "var(--net-blend)" as "multiply" }}
            />
            <rect
              x="10.5"
              y="7"
              width="5"
              height="6"
              rx="1"
              fill="var(--ink)"
            />
          </svg>
          <span translate="no">DevVisual</span>
        </a>
        <nav className="site-nav" aria-label="Điều hướng chính">
          <a
            href="/articles"
            aria-current={page === "articles" ? "location" : undefined}
          >
            Bài viết
          </a>
          <a
            href="/workspace"
            aria-current={page === "workspace" ? "location" : undefined}
          >
            Phòng thực hành
          </a>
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
        </nav>
        <label className="site-theme">
          <span className="visually-hidden">Giao diện</span>
          <SunMoon size={18} aria-hidden="true" />
          <select
            name="theme"
            value={theme}
            onChange={(event) => changeTheme(event.target.value)}
          >
            <option value="system">Hệ thống</option>
            <option value="light">Sáng</option>
            <option value="dark">Tối</option>
          </select>
        </label>
      </header>
      <main
        className={
          page === "home" || page === "workspace" ? "" : "learning-width"
        }
        id="main-content"
        tabIndex={-1}
      >
        {children}
      </main>
      <footer className="site-foot">
        <span>Mọi lệnh đều là mô phỏng, chạy trong trình duyệt của bạn.</span>
        <a href="https://github.com/TheAnh-05-UIT/devvisual/issues">Liên hệ</a>
      </footer>
    </div>
  );
}
